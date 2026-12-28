import type { IPartSolid } from "./IPartSolid";

/**
 * How each material looks bare: its sRGB color, its roughness, from 0 for a mirror to 1 for a matt
 * surface, and for glass how much it hides of what is behind it. All are estimates, which a solid's
 * own color and opacity replace.
 */
export const MATERIAL_FINISH: Readonly<
  Record<
    IPartSolid["material"],
    Readonly<{ color: string; roughness: number; opacity?: number }>
  >
> = {
  aluminium: { color: "#b9bdc2", roughness: 0.4 },
  brass: { color: "#b08d3e", roughness: 0.35 },
  bronze: { color: "#8c6b3f", roughness: 0.45 },
  castIron: { color: "#4a4c4f", roughness: 0.7 },
  gold: { color: "#d4af37", roughness: 0.25 },
  lead: { color: "#6d7075", roughness: 0.7 },
  silver: { color: "#c9ccd0", roughness: 0.25 },
  stainlessSteel: { color: "#b4b8bc", roughness: 0.3 },
  steel: { color: "#8a8d91", roughness: 0.45 },
  wroughtIron: { color: "#55595f", roughness: 0.7 },

  ash: { color: "#c8ab7d", roughness: 0.7 },
  balsa: { color: "#dcc79f", roughness: 0.8 },
  bamboo: { color: "#c9b26d", roughness: 0.6 },
  beech: { color: "#c69a6b", roughness: 0.65 },
  birch: { color: "#d8c19a", roughness: 0.65 },
  ebony: { color: "#2b2320", roughness: 0.5 },
  hickory: { color: "#b98d5c", roughness: 0.65 },
  mahogany: { color: "#6f3324", roughness: 0.55 },
  maple: { color: "#d6b98c", roughness: 0.6 },
  oak: { color: "#a37e52", roughness: 0.7 },
  pine: { color: "#cfa973", roughness: 0.75 },
  rosewood: { color: "#4e2a22", roughness: 0.5 },
  spruce: { color: "#d9bd8e", roughness: 0.75 },
  walnut: { color: "#5a4030", roughness: 0.6 },
  willow: { color: "#c8b48e", roughness: 0.75 },
  yew: { color: "#a8703f", roughness: 0.65 },

  abs: { color: "#3a3d41", roughness: 0.5 },
  acetal: { color: "#e6e4de", roughness: 0.4 },
  acrylic: { color: "#dfe8ea", roughness: 0.1 },
  epoxyGlassFibre: { color: "#c9ced1", roughness: 0.35 },
  foamRubber: { color: "#6b5f57", roughness: 0.95 },
  hardRubber: { color: "#26282b", roughness: 0.75 },
  nylon: { color: "#d5d3cc", roughness: 0.6 },
  polycarbonate: { color: "#d6dfe3", roughness: 0.15 },
  polyethylene: { color: "#d8dadb", roughness: 0.5 },
  polyester: { color: "#5b6066", roughness: 0.9 },
  polypropylene: { color: "#cfd2d4", roughness: 0.5 },
  polystyrene: { color: "#dcdee0", roughness: 0.45 },
  polystyreneFoam: { color: "#eeeeea", roughness: 0.9 },
  polyurethaneFoam: { color: "#d9cfae", roughness: 0.95 },
  pvc: { color: "#8f9499", roughness: 0.5 },
  rubber: { color: "#22262b", roughness: 0.9 },

  ashes: { color: "#8b8985", roughness: 1 },
  bone: { color: "#e3dac6", roughness: 0.6 },
  cardboard: { color: "#b08d62", roughness: 0.95 },
  concrete: { color: "#a3a19b", roughness: 0.95 },
  cork: { color: "#b98f63", roughness: 0.95 },
  glass: { color: "#c8d6da", roughness: 0.05, opacity: 0.3 },
  granite: { color: "#84817e", roughness: 0.6 },
  ice: { color: "#d7e6ec", roughness: 0.15 },
  leather: { color: "#5b3a26", roughness: 0.75 },
  marble: { color: "#dcd9d2", roughness: 0.3 },
  paper: { color: "#eeebe2", roughness: 0.95 },
  porcelain: { color: "#eef0ee", roughness: 0.2 },
};
