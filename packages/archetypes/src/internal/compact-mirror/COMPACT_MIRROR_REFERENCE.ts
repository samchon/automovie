import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";

/**
 * One authored layout of each kind for display and for callers without a
 * measured specimen. No product was measured for it; every figure is an
 * authored choice.
 */
export const COMPACT_MIRROR_REFERENCE: AutoMovieArchetypeCompactMirror.IReference =
  {
    clamshellCompact: { diameter: 0.075, thickness: 0.016, mass: 0.09 },
    handMirror: {
      diameter: 0.15,
      thickness: 0.012,
      frameWidth: 0.012,
      handleLength: 0.11,
      handleWidth: 0.028,
      handleThickness: 0.012,
      mass: 0.25,
    },
  };
