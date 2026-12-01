import type { IAutoMovieMotionHumanRangeExplicit } from "./IAutoMovieMotionHumanRangeExplicit";

/**
 * {@link IAutoMovieMotionHumanRangeExplicit} as saved before its `type` tag.
 */
export interface IAutoMovieMotionHumanRangeSavedExplicit extends Omit<
  IAutoMovieMotionHumanRangeExplicit,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
