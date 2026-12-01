import type { IAutoMovieMotionHumanRangeScaled } from "./IAutoMovieMotionHumanRangeScaled";

export interface IAutoMovieMotionHumanRangeSavedScaled extends Omit<
  IAutoMovieMotionHumanRangeScaled,
  "type"
> {
  type?: never;
}
