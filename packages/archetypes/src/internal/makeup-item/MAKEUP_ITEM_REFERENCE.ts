import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";

/**
 * One authored layout of each kind for display and for callers without a
 * measured specimen. No product was measured for it; every figure is an
 * authored choice.
 */
export const MAKEUP_ITEM_REFERENCE: AutoMovieArchetypeMakeupItem.IReference = {
  compactMirror: { diameter: 0.075, thickness: 0.016, mass: 0.09 },
  makeupBrush: {
    handleLength: 0.12,
    handleDiameter: 0.012,
    ferruleLength: 0.025,
    ferruleDiameter: 0.012,
    bristleLength: 0.035,
    bristleDiameter: 0.03,
    mass: 0.02,
  },
  mascaraTube: {
    tubeLength: 0.105,
    tubeDiameter: 0.022,
    wallThickness: 0.0018,
    capLength: 0.03,
    capDiameter: 0.02,
    mass: 0.018,
  },
  mascaraWand: {
    tubeLength: 0.105,
    wallThickness: 0.0018,
    capLength: 0.03,
    capDiameter: 0.02,
    stemLength: 0.06,
    stemDiameter: 0.0025,
    brushLength: 0.028,
    brushDiameter: 0.009,
    mass: 0.007,
  },
};
