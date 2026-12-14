import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * The minimum-jerk share a claim fades by.
 */
export const WALK_REACH_WEIGHT_SHARE: (u: number) => number =
  AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
