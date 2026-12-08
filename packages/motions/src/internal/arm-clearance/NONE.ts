import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

/**
 * No baseline: every reading of an arm's room counts from zero.
 */
export const NONE: IAutoMovieMotionHumanArmClearance.IBaseline = {
  forearm: 0,
  segments: 0,
};
