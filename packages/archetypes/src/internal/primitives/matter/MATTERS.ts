import type { IMatterRow } from "./IMatterRow";
import type { MatterKind } from "./MatterKind";
import { METAL_SOURCE } from "./METAL_SOURCE";
import { SOLID_SOURCE } from "./SOLID_SOURCE";
import { WOOD_SOURCE } from "./WOOD_SOURCE";

/** Contact material, density and estimated look of every kind. */
export const MATTERS: Readonly<Record<MatterKind, IMatterRow>> = {
  abs: {
    material: "plastic",
    density: { kgPerM3: 1060, source: SOLID_SOURCE },
    look: { color: "#3a3d41", roughness: 0.5, estimate: true },
  },
  acetal: {
    material: "plastic",
    density: { kgPerM3: 1420, source: SOLID_SOURCE },
    look: { color: "#e6e4de", roughness: 0.4, estimate: true },
  },
  acrylic: {
    material: "plastic",
    density: { kgPerM3: 1190, source: SOLID_SOURCE },
    look: { color: "#dfe8ea", roughness: 0.1, estimate: true },
  },
  aluminium: {
    material: "aluminium",
    density: { kgPerM3: 2712, source: METAL_SOURCE },
    look: { color: "#b9bdc2", roughness: 0.4, estimate: true },
  },
  ash: {
    material: "wood",
    density: { kgPerM3: 750, source: WOOD_SOURCE },
    look: { color: "#c8ab7d", roughness: 0.7, estimate: true },
  },
  ashes: {
    material: "stone",
    density: { kgPerM3: 650, source: SOLID_SOURCE },
    look: { color: "#8b8985", roughness: 1, estimate: true },
  },
  balsa: {
    material: "wood",
    density: { kgPerM3: 125, source: WOOD_SOURCE },
    look: { color: "#dcc79f", roughness: 0.8, estimate: true },
  },
  bamboo: {
    material: "wood",
    density: { kgPerM3: 355, source: WOOD_SOURCE },
    look: { color: "#c9b26d", roughness: 0.6, estimate: true },
  },
  beech: {
    material: "wood",
    density: { kgPerM3: 800, source: WOOD_SOURCE },
    look: { color: "#c69a6b", roughness: 0.65, estimate: true },
  },
  birch: {
    material: "wood",
    density: { kgPerM3: 640, source: WOOD_SOURCE },
    look: { color: "#d8c19a", roughness: 0.65, estimate: true },
  },
  bone: {
    material: "ceramic",
    density: { kgPerM3: 1850, source: SOLID_SOURCE },
    look: { color: "#e3dac6", roughness: 0.6, estimate: true },
  },
  brass: {
    material: "steel",
    density: { kgPerM3: 8580, source: METAL_SOURCE },
    look: { color: "#b08d3e", roughness: 0.35, estimate: true },
    note: "Nearest contact material: brass models state steel where a common id is needed.",
  },
  bronze: {
    material: "steel",
    density: { kgPerM3: 8150, source: METAL_SOURCE },
    look: { color: "#8c6b3f", roughness: 0.45, estimate: true },
    note: "Nearest contact material: bronze models use steel, gun bronze models use iron.",
  },
  cardboard: {
    material: "paper",
    density: { kgPerM3: 700, source: SOLID_SOURCE },
    look: { color: "#b08d62", roughness: 0.95, estimate: true },
  },
  castIron: {
    material: "iron",
    density: { kgPerM3: 7300, source: METAL_SOURCE },
    look: { color: "#4a4c4f", roughness: 0.7, estimate: true },
  },
  ceramic: {
    material: "ceramic",
    density: { kgPerM3: 2400, source: SOLID_SOURCE },
    look: { color: "#eef0ee", roughness: 0.2, estimate: true },
  },
  composite: {
    material: "composite",
    density: {
      kgPerM3: 1550,
      estimate: "Estimate: quasi-isotropic carbon-fibre/epoxy laminate, 1550 kg/m3; its sound is stated by the model.",
    },
    look: { color: "#c9ced1", roughness: 0.35, estimate: true },
    note: "Carbon laminate takes the laminate look of epoxy glass fibre; its sound is stated by the model.",
  },
  concrete: {
    material: "concrete",
    density: { kgPerM3: 2200, source: SOLID_SOURCE },
    look: { color: "#a3a19b", roughness: 0.95, estimate: true },
  },
  cork: {
    material: "wood",
    density: { kgPerM3: 225, source: SOLID_SOURCE },
    look: { color: "#b98f63", roughness: 0.95, estimate: true },
  },
  ebony: {
    material: "wood",
    density: { kgPerM3: 1220, source: WOOD_SOURCE },
    look: { color: "#2b2320", roughness: 0.5, estimate: true },
  },
  epoxyGlassFibre: {
    material: "plastic",
    density: { kgPerM3: 1500, source: SOLID_SOURCE },
    look: { color: "#c9ced1", roughness: 0.35, estimate: true },
  },
  fabric: {
    material: "fabric",
    density: {
      kgPerM3: 675,
      estimate: "Estimate: half the density of solid polyester, 1350 kg/m3.",
    },
    look: { color: "#c9c3b6", roughness: 0.95, estimate: true },
  },
  foam: {
    material: "foam",
    density: { kgPerM3: 30, source: SOLID_SOURCE },
    look: { color: "#d8c65a", roughness: 0.95, estimate: true },
  },
  foamRubber: {
    material: "foam",
    density: { kgPerM3: 155, source: SOLID_SOURCE },
    look: { color: "#6b5f57", roughness: 0.95, estimate: true },
  },
  food: {
    material: "food",
    density: {
      kgPerM3: 1000,
      estimate: "Estimate: food weighs what water does.",
    },
    look: { color: "#b07a45", roughness: 0.5, estimate: true },
  },
  glass: {
    material: "glass",
    density: { kgPerM3: 2600, source: SOLID_SOURCE },
    look: { color: "#c8d6da", roughness: 0.05, opacity: 0.3, estimate: true },
  },
  gold: {
    material: "steel",
    density: { kgPerM3: 19320, source: METAL_SOURCE },
    look: { color: "#d4af37", roughness: 0.25, estimate: true },
    note: "Nearest contact material: no gold contact id exists; steel is the nearest metal.",
  },
  granite: {
    material: "stone",
    density: { kgPerM3: 2700, source: SOLID_SOURCE },
    look: { color: "#84817e", roughness: 0.6, estimate: true },
  },
  hardRubber: {
    material: "rubber",
    density: { kgPerM3: 1200, source: SOLID_SOURCE },
    look: { color: "#26282b", roughness: 0.75, estimate: true },
  },
  hickory: {
    material: "wood",
    density: { kgPerM3: 765, source: WOOD_SOURCE },
    look: { color: "#b98d5c", roughness: 0.65, estimate: true },
  },
  ice: {
    material: "ice",
    density: {
      kgPerM3: 916.8,
      source: "USACE EM 1110-2-1612 section 2-2, freshwater ice at 0 C.",
    },
    look: { color: "#d7e6ec", roughness: 0.15, estimate: true },
  },
  iron: {
    material: "iron",
    density: { kgPerM3: 7300, source: METAL_SOURCE },
    look: { color: "#4a4c4f", roughness: 0.7, estimate: true },
  },
  lead: {
    material: "lead",
    density: { kgPerM3: 11340, source: METAL_SOURCE },
    look: { color: "#6d7075", roughness: 0.7, estimate: true },
  },
  leather: {
    material: "leather",
    density: { kgPerM3: 860, source: SOLID_SOURCE },
    look: { color: "#5b3a26", roughness: 0.75, estimate: true },
  },
  mahogany: {
    material: "wood",
    density: { kgPerM3: 675, source: WOOD_SOURCE },
    look: { color: "#6f3324", roughness: 0.55, estimate: true },
  },
  maple: {
    material: "wood",
    density: { kgPerM3: 685, source: WOOD_SOURCE },
    look: { color: "#d6b98c", roughness: 0.6, estimate: true },
  },
  marble: {
    material: "stone",
    density: { kgPerM3: 2700, source: SOLID_SOURCE },
    look: { color: "#dcd9d2", roughness: 0.3, estimate: true },
  },
  nylon: {
    material: "plastic",
    density: { kgPerM3: 1150, source: SOLID_SOURCE },
    look: { color: "#d5d3cc", roughness: 0.6, estimate: true },
  },
  oak: {
    material: "wood",
    density: { kgPerM3: 750, source: WOOD_SOURCE },
    look: { color: "#a37e52", roughness: 0.7, estimate: true },
  },
  paper: {
    material: "paper",
    density: { kgPerM3: 925, source: SOLID_SOURCE },
    look: { color: "#eeebe2", roughness: 0.95, estimate: true },
  },
  pine: {
    material: "wood",
    density: { kgPerM3: 510, source: WOOD_SOURCE },
    look: { color: "#cfa973", roughness: 0.75, estimate: true },
  },
  plastic: {
    material: "plastic",
    density: { kgPerM3: 925, source: SOLID_SOURCE },
    look: { color: "#cfd2d4", roughness: 0.5, estimate: true },
  },
  polycarbonate: {
    material: "plastic",
    density: { kgPerM3: 1200, source: SOLID_SOURCE },
    look: { color: "#d6dfe3", roughness: 0.15, estimate: true },
  },
  polyethylene: {
    material: "plastic",
    density: { kgPerM3: 960, source: SOLID_SOURCE },
    look: { color: "#d8dadb", roughness: 0.5, estimate: true },
  },
  polyester: {
    material: "plastic",
    density: { kgPerM3: 1350, source: SOLID_SOURCE },
    look: { color: "#5b6066", roughness: 0.9, estimate: true },
  },
  polypropylene: {
    material: "plastic",
    density: { kgPerM3: 925, source: SOLID_SOURCE },
    look: { color: "#cfd2d4", roughness: 0.5, estimate: true },
  },
  polystyrene: {
    material: "plastic",
    density: { kgPerM3: 1030, source: SOLID_SOURCE },
    look: { color: "#dcdee0", roughness: 0.45, estimate: true },
  },
  polystyreneFoam: {
    material: "foam",
    density: { kgPerM3: 22.5, source: SOLID_SOURCE },
    look: { color: "#eeeeea", roughness: 0.9, estimate: true },
  },
  polyurethaneFoam: {
    material: "foam",
    density: { kgPerM3: 30, source: SOLID_SOURCE },
    look: { color: "#d9cfae", roughness: 0.95, estimate: true },
  },
  porcelain: {
    material: "ceramic",
    density: { kgPerM3: 2400, source: SOLID_SOURCE },
    look: { color: "#eef0ee", roughness: 0.2, estimate: true },
  },
  pvc: {
    material: "plastic",
    density: { kgPerM3: 1405, source: SOLID_SOURCE },
    look: { color: "#8f9499", roughness: 0.5, estimate: true },
  },
  rosewood: {
    material: "wood",
    density: { kgPerM3: 900, source: WOOD_SOURCE },
    look: { color: "#4e2a22", roughness: 0.5, estimate: true },
  },
  rubber: {
    material: "rubber",
    density: { kgPerM3: 1100, source: SOLID_SOURCE },
    look: { color: "#22262b", roughness: 0.9, estimate: true },
  },
  silver: {
    material: "steel",
    density: { kgPerM3: 10490, source: METAL_SOURCE },
    look: { color: "#c9ccd0", roughness: 0.25, estimate: true },
    note: "Nearest contact material: no silver contact id exists; steel is the nearest metal.",
  },
  spruce: {
    material: "wood",
    density: { kgPerM3: 450, source: WOOD_SOURCE },
    look: { color: "#d9bd8e", roughness: 0.75, estimate: true },
  },
  stainlessSteel: {
    material: "steel",
    density: { kgPerM3: 7740, source: METAL_SOURCE },
    look: { color: "#b4b8bc", roughness: 0.3, estimate: true },
  },
  steel: {
    material: "steel",
    density: { kgPerM3: 7850, source: METAL_SOURCE },
    look: { color: "#8a8d91", roughness: 0.45, estimate: true },
  },
  stone: {
    material: "stone",
    density: { kgPerM3: 2700, source: SOLID_SOURCE },
    look: { color: "#84817e", roughness: 0.6, estimate: true },
  },
  walnut: {
    material: "wood",
    density: { kgPerM3: 670, source: WOOD_SOURCE },
    look: { color: "#5a4030", roughness: 0.6, estimate: true },
  },
  wax: {
    material: "wax",
    density: {
      kgPerM3: 900,
      estimate: "Estimate: wax floats on water.",
    },
    look: { color: "#efe6cf", roughness: 0.5, estimate: true },
  },
  willow: {
    material: "wood",
    density: { kgPerM3: 500, source: WOOD_SOURCE },
    look: { color: "#c8b48e", roughness: 0.75, estimate: true },
  },
  wood: {
    material: "wood",
    density: { kgPerM3: 800, source: WOOD_SOURCE },
    look: { color: "#c69a6b", roughness: 0.65, estimate: true },
  },
  wroughtIron: {
    material: "iron",
    density: { kgPerM3: 7750, source: METAL_SOURCE },
    look: { color: "#55595f", roughness: 0.7, estimate: true },
  },
  yew: {
    material: "wood",
    density: { kgPerM3: 670, source: WOOD_SOURCE },
    look: { color: "#a8703f", roughness: 0.65, estimate: true },
  },
};
