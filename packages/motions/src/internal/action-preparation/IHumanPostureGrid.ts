import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A plan's postures read once at the seconds of a grid, matched by index: the
 * prepared samples a planner walks instead of reading the plan's posture again
 * (ozz-animation `SamplingJob`, which fills its prepared context once and
 * reads it by index).
 */
export interface IHumanPostureGrid {
  /** The grid's seconds, ascending. */
  times: readonly number[];

  /** The plan's posture at each of `times`. */
  postures: readonly IAutoMovieMotionHumanPosture[];
}
