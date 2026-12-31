/**
 * Densities of common materials, kilograms per cubic metre.
 *
 * A part takes its material's value as its relative density, so that parts of
 * different materials divide one measured mass as their real materials do, and
 * a model without a measured mass can weigh itself with a density of 1.
 *
 * Opened on 2026-12-23: The Engineering ToolBox, "Metals and Alloys -
 * Densities" (https://www.engineeringtoolbox.com/metal-alloys-densities-d_50.html),
 * "Wood Species - Densities" (https://www.engineeringtoolbox.com/wood-density-d_40.html)
 * and "Solids - Densities"
 * (https://www.engineeringtoolbox.com/density-solids-d_1265.html). Where a table
 * gives a range, the value here is its middle. Ice is freshwater ice at 0 °C,
 * USACE EM 1110-2-1612, section 2-2.
 */
export const MATERIAL_DENSITIES = {
  // Metals.
  aluminium: 2712,
  brass: 8580,
  bronze: 8150,
  castIron: 7300,
  gold: 19320,
  lead: 11340,
  silver: 10490,
  stainlessSteel: 7740,
  steel: 7850,
  wroughtIron: 7750,

  // Woods, air dry.
  ash: 750,
  balsa: 125,
  bamboo: 355,
  beech: 800,
  birch: 640,
  ebony: 1220,
  hickory: 765,
  mahogany: 675,
  maple: 685,
  oak: 750,
  pine: 510,
  rosewood: 900,
  spruce: 450,
  walnut: 670,
  willow: 500,
  yew: 670,

  // Plastics and rubbers.
  abs: 1060,
  acetal: 1420,
  acrylic: 1190,
  epoxyGlassFibre: 1500,
  foamRubber: 155,
  hardRubber: 1200,
  nylon: 1150,
  polycarbonate: 1200,
  polyethylene: 960,
  polyester: 1350,
  polypropylene: 925,
  polystyrene: 1030,
  polystyreneFoam: 22.5,
  polyurethaneFoam: 30,
  pvc: 1405,
  rubber: 1100,

  // Other solids.
  ashes: 650,
  bone: 1850,
  cardboard: 700,
  concrete: 2200,
  cork: 225,
  glass: 2600,
  granite: 2700,
  ice: 916.8,
  leather: 860,
  marble: 2700,
  paper: 925,
  porcelain: 2400,
} as const;
