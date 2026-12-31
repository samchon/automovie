import type { AutoMovieArchetypeDiveMask } from "../../../../../templates/props/AutoMovieArchetypeDiveMask";

/** An estimated lens, skirt and strap where the author states none, metres. */
export const DIVE_MASK_REFERENCE: Readonly<
  Record<AutoMovieArchetypeDiveMask.ShapeDimension, number>
> = {
  lensDepth: 0.03,
  skirtDepth: 0.03,
  skirtThickness: 0.004,
  strapReach: 0.17,
  strapHeight: 0.02,
  strapThickness: 0.003,
  seatDepth: 0.005,
  noseReach: 0.01,
};
