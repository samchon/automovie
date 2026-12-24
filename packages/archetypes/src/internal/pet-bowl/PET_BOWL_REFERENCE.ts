import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/**
 * One authored layout of each kind for display and for callers without a
 * measured specimen. No product was measured for it; every figure is an
 * authored choice.
 */
export const PET_BOWL_REFERENCE: AutoMovieArchetypePetBowl.IReference = {
  bowl: {
    baseDiameter: 0.24,
    rimDiameter: 0.18,
    floorDiameter: 0.13,
    height: 0.075,
    wallThickness: 0.008,
    floorThickness: 0.012,
    footHeight: 0.008,
    mass: 0.45,
  },
  foodScoop: {
    cupDiameter: 0.11,
    cupBaseDiameter: 0.075,
    cupDepth: 0.07,
    wallThickness: 0.004,
    handleLength: 0.11,
    handleWidth: 0.025,
    handleThickness: 0.012,
    mass: 0.06,
  },
  foodBag: {
    bagWidth: 0.17,
    bagDepth: 0.075,
    bagHeight: 0.28,
    wallThickness: 0.001,
    fill: 0.16,
    mass: 0.05,
  },
};
