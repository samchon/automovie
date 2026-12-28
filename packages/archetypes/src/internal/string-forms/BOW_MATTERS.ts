import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/** What a bow is made of. */
export const BOW_MATTERS = {
  /**
   * Pernambuco, about as heavy as water, kg/m³. With this density the reference bow of a cello has
   * its reference mass.
   */
  stick: { matter: "wood", kgPerM3: 1064 },
  frog: { matter: "wood", kgPerM3: MATERIAL_DENSITIES.ebony },
  metal: { matter: "steel" },
} as const;
