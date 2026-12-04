import type { IWalkRange } from "../../internal/gait-admission/IWalkRange";

/*
 * The admitted arm-swing scale (`IAutoMovieMotionHumanWalkParams.armSwing`):
 * inclusive, dimensionless.
 */
export const WALK_ARM_SWING_RANGE: Readonly<IWalkRange> = {
  minimum: 0,
  maximum: 2,
};
