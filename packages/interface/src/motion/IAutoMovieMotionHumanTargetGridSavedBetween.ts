import type { IAutoMovieMotionHumanTargetGridBetween } from "./IAutoMovieMotionHumanTargetGridBetween";

/**
 * {@link IAutoMovieMotionHumanTargetGridBetween} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanTargetGridSavedBetween extends Omit<
  IAutoMovieMotionHumanTargetGridBetween,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
