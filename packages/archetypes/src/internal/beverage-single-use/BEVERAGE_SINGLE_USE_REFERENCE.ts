import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";

/**
 * One authored layout of each kind for display and for callers without a
 * measured specimen. No product was measured for it; every figure is an
 * authored choice.
 */
export const BEVERAGE_SINGLE_USE_REFERENCE: AutoMovieArchetypeBeverageSingleUse.IReference =
  {
    takeawayCup: {
      rimDiameter: 0.09,
      upperDiameter: 0.082,
      lowerDiameter: 0.068,
      baseDiameter: 0.058,
      height: 0.11,
      wallThickness: 0.0012,
      sleeveBase: 0.03,
      sleeveHeight: 0.06,
      sleeveThickness: 0.0025,
      lidHeight: 0.012,
      sipDiameter: 0.012,
      mass: 0.02,
    },
    takeawayLid: {
      rimDiameter: 0.09,
      wallThickness: 0.0012,
      lidHeight: 0.012,
      sipDiameter: 0.012,
      mass: 0.003,
    },
    beverageCan: {
      diameter: 0.066,
      neckDiameter: 0.054,
      height: 0.12,
      shoulderHeight: 0.008,
      recessDepth: 0.004,
      wallThickness: 0.0012,
      tabLength: 0.022,
      tabWidth: 0.012,
      tabThickness: 0.0008,
      mass: 0.015,
    },
  };
