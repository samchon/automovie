import type { IAutoMovieMotionHumanTimingExplicitSeconds } from "./IAutoMovieMotionHumanTimingExplicitSeconds";

/**
 * {@link IAutoMovieMotionHumanTimingExplicitSeconds} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanTimingSavedExplicitSeconds extends Omit<
  IAutoMovieMotionHumanTimingExplicitSeconds,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
