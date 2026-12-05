import type { IWalkRange } from "./IWalkRange";

/**
 * The admitted step-length scale (`IAutoMovieMotionHumanWalkParams.stride`):
 * inclusive, dimensionless.
 */
export const WALK_STRIDE_RANGE: Readonly<IWalkRange> = {
  minimum: 0.6,
  maximum: 1.3,
};
