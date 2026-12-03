import type { IAutoMovieMotionHumanRangeScaled } from "./IAutoMovieMotionHumanRangeScaled";

/** {@link IAutoMovieMotionHumanRangeScaled} as saved before its `type` tag. */
export interface IAutoMovieMotionHumanRangeSavedScaled extends Omit<
  IAutoMovieMotionHumanRangeScaled,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
