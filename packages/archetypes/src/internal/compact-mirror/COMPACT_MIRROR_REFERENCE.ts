import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";

/**
 * One layout of each kind for display and for callers without a measured
 * specimen. The compact's diameter and thickness are a maker's. Its mass and
 * every figure of the hand mirror are an authored choice: no maker's figures of
 * a round hand mirror were found.
 *
 * @reference APG Packaging, ABS, Round Single Pan Compact with Mirror,
 *   APG-400090,
 *   https://apackaginggroup.com/collections/compacts/products/abs-round-single-pan-compact-with-mirror:
 *   height by diameter 22.8 x 82 mm, taken unchanged.
 */
export const COMPACT_MIRROR_REFERENCE: AutoMovieArchetypeCompactMirror.IReference =
  {
    clamshellCompact: { diameter: 0.082, thickness: 0.0228, mass: 0.09 },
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
