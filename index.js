// Dimensions
const width = 900;
const height = 700;
const chartWidth = 400;
const chartHeight = 350;
const pieRadius = Math.min(chartWidth, chartHeight) / 2 - 40;

// Sélection des éléments SVG
const mapSvg = d3.select('#map').attr("width", width).attr("height", height);
const barChartSvg = d3.select('#bar-chart').attr("width", chartWidth).attr("height", chartHeight);
const pieChartSvg = d3.select('#pie-chart').attr("width", chartWidth).attr("height", chartHeight);

// Données des régions intégrées directement
const regionData = {
    "Tanger-Tétouan-Al Hoceïma": { feminin: 6527, masculin: 19018, total: 25545 },
    "Oriental": { feminin: 5552, masculin: 17602, total: 23154 },
    "Fès-Meknès": { feminin: 14492, masculin: 30833, total: 45325 },
    "Rabat-Salé-Kénitra": { feminin: 32112, masculin: 54219, total: 86331 },
    "Béni Mellal-Khénifra": { feminin: 4095, masculin: 13604, total: 17699 },
    "Casablanca-Settat": { feminin: 26475, masculin: 45839, total: 72314 },
    "Marrakech-Safi": { feminin: 11035, masculin: 22907, total: 33942 },
    "Drâa-Tafilalet": { feminin: 1019, masculin: 7059, total: 8078 },
    "Souss-Massa": { feminin: 3215, masculin: 11802, total: 15017 },
    "Guelmim-Oued Noun": { feminin: 206, masculin: 1447, total: 1653 },
    "Laâyoune-Sakia El Hamra": { feminin: 370, masculin: 1355, total: 1725 },
    "Dakhla-Oued Ed Dahab": { feminin: 76, masculin: 292, total: 368 }
};

// Mapping des noms de régions entre français et arabe (basé sur les noms de la carte)
const regionNames = {
    "Tanger-Tétouan-Al Hoceïma": "طنجة تطوان الحسيمة",
    "Oriental": "الشرقية", 
    "Fès-Meknès": "فاس-مكناس",
    "Rabat-Salé-Kénitra": "الرباط-سلا-القنيطرة",
    "Béni Mellal-Khénifra": "بني ملال-خنيفرة",
    "Casablanca-Settat": "الدار البيضاء-سطات",
    "Marrakech-Safi": "مراكش-أسفي",
    "Drâa-Tafilalet": "درعة تافيلالت",
    "Souss-Massa": "سوس-ماسة",
    "Guelmim-Oued Noun": "كلميم وادي نون",
    "Laâyoune-Sakia El Hamra": "العيون الساقية الحمراء",
    "Dakhla-Oued Ed Dahab": "الداخلة-وادي الذهب"
};

// Mapping inverse pour trouver le nom français à partir de l'arabe
const arabicToFrenchMapping = {};
Object.keys(regionNames).forEach(frenchName => {
    arabicToFrenchMapping[regionNames[frenchName]] = frenchName;
});

// Stocker les données des régions pour y accéder dans les événements
let regionsData = [];

// Couleurs pour les graphiques
const colors = {
    feminin: '#e74c3c',
    masculin: '#3498db'
};

// Créer l'infobulle
const tooltip = d3.select('body').append('div')
    .attr('class', 'tooltip')
    .style('opacity', 0);

// Fonction pour obtenir le nom de la région (avec gestion d'erreur)
function getRegionName(region) {
    if (!region || !region.properties) {
        console.log('Region ou properties est undefined:', region);
        return 'Région inconnue';
    }
    
    // Essayer différentes propriétés possibles
    const possibleProperties = ['name:ar', 'name_ar', 'name', 'NAME_AR', 'NAME', 'region', 'nom'];
    
    for (const prop of possibleProperties) {
        if (region.properties[prop]) {
            return region.properties[prop];
        }
    }
    
    // Si aucune propriété n'est trouvée
    console.log('Aucune propriété trouvée, propriétés disponibles:', region.properties);
    return 'Région inconnue';
}

// Chargement de la carte des régions
function loadMap() {
    d3.json('https://cdn.jsdelivr.net/npm/morocco-map/data/regions.json')
        .then(data => {
            console.log('Carte TopoJSON chargée:', data);
            const regions = topojson.feature(data, data.objects.regions);
            regionsData = regions.features; // Stocker les données pour y accéder plus tard
            
            console.log('Features des régions:', regions.features);
            
            // Vérifier les propriétés disponibles
            if (regions.features.length > 0) {
                console.log('Propriétés disponibles dans le premier feature:', Object.keys(regions.features[0].properties));
                console.log('Valeurs des propriétés:', regions.features[0].properties);
                
                // Afficher tous les noms des régions pour le débogage
                console.log('Noms des régions trouvés:');
                regions.features.forEach((feature, index) => {
                    const name = getRegionName(feature);
                    console.log(`${index + 1}. ${name}`);
                });
            }
            
            // Projection pour la carte
            const projection = d3.geoMercator().fitSize([width, height], regions);
            const pathGenerator = d3.geoPath().projection(projection);
            
            // Dessin des régions
            const regionPaths = mapSvg.selectAll('path')
                .data(regions.features)
                .enter()
                .append('path')
                .attr('class', 'region')
                .attr('d', pathGenerator)
                .attr('data-index', (d, i) => i) // Stocker l'index pour y accéder plus tard
                .on('click', function(event, d) {
                    // Récupérer l'index stocké
                    const index = parseInt(d3.select(this).attr('data-index'));
                    const region = regionsData[index];
                    
                    if (!region) {
                        console.error('Région non trouvée pour l index:', index);
                        return;
                    }
                    
                    // Désélectionner toutes les régions
                    mapSvg.selectAll('.region').classed('selected', false);
                    
                    // Sélectionner la région cliquée
                    d3.select(this).classed('selected', true);
                    
                    // Afficher les données de la région
                    const regionName = getRegionName(region);
                    console.log('Région cliquée:', regionName, 'Index:', index);
                    displayRegionData(regionName);
                })
                .on('mouseover', function(event, d) {
                    // Récupérer l'index stocké
                    const index = parseInt(d3.select(this).attr('data-index'));
                    const region = regionsData[index];
                    
                    if (!region) {
                        console.error('Région non trouvée pour l index:', index);
                        return;
                    }
                    
                    const arabicName = getRegionName(region);
                    const frenchName = arabicToFrenchMapping[arabicName] || arabicName;
                    const data = regionData[frenchName];
                    
                    let tooltipContent = `${arabicName}`;
                    if (frenchName !== arabicName) {
                        tooltipContent += `<br>${frenchName}`;
                    }
                    if (data) {
                        tooltipContent += `<br>Total: ${data.total.toLocaleString()}`;
                    } else {
                        tooltipContent += `<br>Données non disponibles`;
                    }
                    
                    // Afficher le nom de la région au survol
                    tooltip
                        .style('opacity', 1)
                        .html(tooltipContent)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 28) + 'px');
                })
                .on('mouseout', function() {
                    tooltip.style('opacity', 0);
                });
            
            // Ajouter des étiquettes aux régions
            mapSvg.selectAll('.region-label')
                .data(regions.features)
                .enter()
                .append('text')
                .attr('class', 'region-label')
                .attr('transform', d => {
                    const centroid = pathGenerator.centroid(d);
                    return `translate(${centroid[0]}, ${centroid[1]})`;
                })
                .text(d => {
                    const name = getRegionName(d);
                    // Utiliser un nom abrégé pour les petites régions
                    if (name.length > 10) {
                        return name.split(' ')[0];
                    }
                    return name;
                })
                .style('font-size', '8px')
                .style('pointer-events', 'none');
                
            console.log('Carte dessinée avec succès');
            
            // Afficher un message de débogage
            d3.select('.header').append('p')
                .style('color', 'green')
                .style('font-size', '14px')
                .text('Carte chargée - Cliquez sur une région pour voir les données');
        })
        .catch(error => {
            console.error('Erreur lors du chargement de la carte:', error);
            d3.select('.header').append('p')
                .style('color', 'red')
                .text('Erreur de chargement de la carte: ' + error);
            
            // Créer une carte de secours avec des rectangles
            createFallbackMap();
        });
}

// Créer une carte de secours si le chargement échoue
function createFallbackMap() {
    console.log('Création d une carte de secours...');
    
    // Créer des régions simples (rectangles) pour chaque région
    const regions = Object.keys(regionNames);
    const cols = 4;
    const regionWidth = width / cols;
    const regionHeight = 60;
    
    mapSvg.selectAll('.fallback-region')
        .data(regions)
        .enter()
        .append('rect')
        .attr('class', 'region')
        .attr('x', (d, i) => (i % cols) * regionWidth + 10)
        .attr('y', (d, i) => Math.floor(i / cols) * regionHeight + 10)
        .attr('width', regionWidth - 20)
        .attr('height', regionHeight - 10)
        .attr('data-region', d => d)
        .on('click', function(event, d) {
            mapSvg.selectAll('.region').classed('selected', false);
            d3.select(this).classed('selected', true);
            displayRegionData(regionNames[d]);
        })
        .on('mouseover', function(event, d) {
            tooltip
                .style('opacity', 1)
                .html(`${regionNames[d]}<br>${d}`)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 28) + 'px');
        })
        .on('mouseout', function() {
            tooltip.style('opacity', 0);
        });
    
    // Ajouter les labels
    mapSvg.selectAll('.fallback-label')
        .data(regions)
        .enter()
        .append('text')
        .attr('class', 'region-label')
        .attr('x', (d, i) => (i % cols) * regionWidth + regionWidth / 2)
        .attr('y', (d, i) => Math.floor(i / cols) * regionHeight + regionHeight / 2)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .text(d => regionNames[d])
        .style('font-size', '10px')
        .style('pointer-events', 'none');
}

// Fonction pour afficher les données d'une région
function displayRegionData(arabicRegionName) {
    console.log('Affichage des données pour:', arabicRegionName);
    
    // Trouver le nom français correspondant
    let frenchRegionName = arabicToFrenchMapping[arabicRegionName];
    
    // Si pas de correspondance directe, chercher une correspondance partielle
    if (!frenchRegionName) {
        for (const [french, arabic] of Object.entries(regionNames)) {
            if (arabic.includes(arabicRegionName) || arabicRegionName.includes(arabic)) {
                frenchRegionName = french;
                break;
            }
        }
    }
    
    // Si toujours pas trouvé, utiliser le nom arabe directement
    if (!frenchRegionName) {
        frenchRegionName = arabicRegionName;
    }
    
    const data = regionData[frenchRegionName];
    
    console.log('Nom français:', frenchRegionName, 'Données:', data);
    
    // Mettre à jour les titres des graphiques
    d3.select('#bar-chart-title')
        .html(`Graphique à barres - ${frenchRegionName}`);
    d3.select('#pie-chart-title')
        .html(`Répartition - ${frenchRegionName}`);
    
    // Effacer les graphiques précédents
    barChartSvg.selectAll('*').remove();
    pieChartSvg.selectAll('*').remove();
    
    if (!data) {
        const noDataText = `Aucune donnée disponible pour "${frenchRegionName}"`;
        barChartSvg.append('text')
            .attr('x', chartWidth / 2)
            .attr('y', chartHeight / 2)
            .attr('text-anchor', 'middle')
            .attr('class', 'no-data')
            .text(noDataText);
        pieChartSvg.append('text')
            .attr('x', chartWidth / 2)
            .attr('y', chartHeight / 2)
            .attr('text-anchor', 'middle')
            .attr('class', 'no-data')
            .text(noDataText);
        return;
    }
    
    // Afficher les deux graphiques
    displayBarChart(data, frenchRegionName);
    displayPieChart(data, frenchRegionName);
}

// Fonction pour afficher le graphique à barres
// Fonction pour afficher le graphique à barres avec animations avancées
// Fonction pour afficher le graphique à barres avec animations avancées
function displayBarChart(data, regionName) {

    // 🔥 Nettoyer l'ancien graphique
    barChartSvg.selectAll("*").remove();

    // -----------------------------
    // Données
    // -----------------------------
    const chartData = [
        { category: 'Féminin', value: data.feminin, class: 'feminin' },
        { category: 'Masculin', value: data.masculin, class: 'masculin' }
    ];
    
    const xScale = d3.scaleBand()
        .domain(chartData.map(d => d.category))
        .range([0, chartWidth - 80])
        .padding(0.3);
    
    const yScale = d3.scaleLinear()
        .domain([0, d3.max(chartData, d => d.value)])
        .range([chartHeight - 50, 20]);

    const xAxis = d3.axisBottom(xScale);
    const yAxis = d3.axisLeft(yScale).tickFormat(d => d3.format(',')(d));

    // Axes
    barChartSvg.append('g')
        .attr('transform', `translate(40, ${chartHeight - 50})`)
        .call(xAxis);

    barChartSvg.append('g')
        .attr('transform', `translate(40, 0)`)
        .call(yAxis);

    // -----------------------------
    // Barres animées
    // -----------------------------
    const bars = barChartSvg.selectAll('.bar')
        .data(chartData)
        .enter()
        .append('rect')
        .attr('class', d => `bar ${d.class}`)
        .attr('x', d => xScale(d.category) + 40)
        .attr('width', xScale.bandwidth())
        .attr('y', chartHeight - 50)
        .attr('height', 0)
        .attr('fill', d => colors[d.class])
        .transition()
        .duration(1200)
        .delay((d, i) => i * 300)
        .ease(d3.easeElasticOut.period(0.5))
        .attr('y', d => yScale(d.value))
        .attr('height', d => chartHeight - 50 - yScale(d.value));

    // Labels
    barChartSvg.selectAll('.bar-label')
        .data(chartData)
        .enter()
        .append('text')
        .attr('class', 'bar-label')
        .attr('x', d => xScale(d.category) + xScale.bandwidth() / 2 + 40)
        .attr('y', chartHeight - 55)
        .attr('text-anchor', 'middle')
        .style('opacity', 0)
        .text(d => d.value.toLocaleString())
        .transition()
        .duration(800)
        .delay((d, i) => i * 300 + 600)
        .style('opacity', 1)
        .attr('y', d => yScale(d.value) - 10);

    // Total
    barChartSvg.append("text")
        .attr("x", chartWidth - 70)
        .attr("y", 30)
        .style("font-weight", "bold")
        .text(`Total: ${data.total.toLocaleString()}`);
}


// Fonction pour afficher le graphique camembert avec animations avancées
// Fonction pour afficher le graphique camembert - version ultra simple
function displayPieChart(data, regionName) {

    // 🔥 Nettoyer l'ancien camembert
    pieChartSvg.selectAll("*").remove();

    const pieData = [
        { category: 'Féminin', value: data.feminin, color: colors.feminin },
        { category: 'Masculin', value: data.masculin, color: colors.masculin }
    ];

    const centerX = chartWidth / 2;
    const centerY = chartHeight / 2;

    const pie = d3.pie().value(d => d.value).sort(null);

    const arc = d3.arc()
        .innerRadius(0)
        .outerRadius(pieRadius);

    const arcs = pie(pieData);

    const chartGroup = pieChartSvg.append("g")
        .attr("transform", `translate(${centerX},${centerY})`);

    // -----------------------------
    // Slices animés
    // -----------------------------
    chartGroup.selectAll("path")
        .data(arcs)
        .enter()
        .append("path")
        .attr("fill", d => d.data.color)
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .transition()
        .duration(1000)
        .attrTween("d", function(d) {
            const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
            return t => arc(i(t));
        });

    // -----------------------------
    // Labels
    // -----------------------------
    chartGroup.selectAll("text")
        .data(arcs)
        .enter()
        .append("text")
        .attr("transform", d => `translate(${arc.centroid(d)})`)
        .attr("text-anchor", "middle")
        .style("opacity", 0)
        .text(d => `${((d.data.value / data.total) * 100).toFixed(1)}%`)
        .transition()
        .delay(1200)
        .style("opacity", 1);

    // -----------------------------
    // Centre
    // -----------------------------
    chartGroup.append("text")
        .attr("y", -10)
        .attr("text-anchor", "middle")
        .text("Total")
        .style("opacity", 0)
        .transition()
        .delay(1200)
        .style("opacity", 1);

    chartGroup.append("text")
        .attr("y", 15)
        .attr("text-anchor", "middle")
        .text(data.total.toLocaleString())
        .style("opacity", 0)
        .transition()
        .delay(1200)
        .style("opacity", 1);
}

// Démarrer le chargement de la carte
console.log('Démarrage du chargement de la carte...');
loadMap();