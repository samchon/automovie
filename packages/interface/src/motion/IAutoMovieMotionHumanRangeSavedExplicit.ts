import type { IAutoMovieMotionHumanRangeExplicit } from "./IAutoMovieMotionHumanRangeExplicit";

export interface IAutoMovieMotionHumanRangeSavedExplicit extends Omit<
  IAutoMovieMotionHumanRangeExplicit,
  "type"
> {
  type?: never;
}
