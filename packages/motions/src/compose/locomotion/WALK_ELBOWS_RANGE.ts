import type { IWalkRange } from "../../internal/gait-admission/IWalkRange";

/*
 * The admitted added shoulder abduction
 * (`IAutoMovieMotionHumanWalkParams.elbows`): inclusive, degrees.
 */
export const WALK_ELBOWS_RANGE: Readonly<IWalkRange> = {
  minimum: 0,
  maximum: 30,
};
