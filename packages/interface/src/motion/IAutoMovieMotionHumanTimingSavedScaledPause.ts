import type { IAutoMovieMotionHumanTimingScaledPause } from "./IAutoMovieMotionHumanTimingScaledPause";

/**
 * {@link IAutoMovieMotionHumanTimingScaledPause} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanTimingSavedScaledPause extends Omit<
  IAutoMovieMotionHumanTimingScaledPause,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
