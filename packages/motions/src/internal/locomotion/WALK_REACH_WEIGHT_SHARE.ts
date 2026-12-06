import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * The minimum-jerk share a claim fades by.
 */
export const WALK_REACH_WEIGHT_SHARE: (u: number) => number =
  AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
