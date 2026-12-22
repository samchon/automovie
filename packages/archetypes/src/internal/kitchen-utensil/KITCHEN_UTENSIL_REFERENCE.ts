import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";

/**
 * One authored layout of each kind for display and for callers without a
 * measured specimen. No product was measured for it; every figure is an
 * authored choice.
 */
export const KITCHEN_UTENSIL_REFERENCE: AutoMovieArchetypeKitchenUtensil.IReference =
  {
    peeler: {
      handleLength: 0.11,
      handleDiameter: 0.022,
      headLength: 0.05,
      headWidth: 0.06,
      bladeDepth: 0.008,
      mass: 0.06,
    },
    grater: {
      width: 0.11,
      depth: 0.08,
      height: 0.22,
      wallThickness: 0.0012,
      holeWidth: 0.012,
      holeHeight: 0.018,
      handleRise: 0.05,
      handleDiameter: 0.016,
      mass: 0.3,
    },
    rollingPin: {
      barrelLength: 0.25,
      barrelDiameter: 0.06,
      handleLength: 0.11,
      handleDiameter: 0.03,
      mass: 0.7,
    },
    spatula: {
      handleLength: 0.14,
      handleWidth: 0.026,
      handleThickness: 0.012,
      neckLength: 0.06,
      bladeLength: 0.1,
      bladeWidth: 0.075,
      bladeThickness: 0.0015,
      mass: 0.09,
    },
    whisk: {
      handleLength: 0.12,
      handleDiameter: 0.024,
      headLength: 0.16,
      headWidth: 0.075,
      wireDiameter: 0.0022,
      mass: 0.1,
    },
    tongs: {
      armLength: 0.25,
      armWidth: 0.018,
      armThickness: 0.0016,
      openWidth: 0.08,
      mass: 0.11,
    },
  };
