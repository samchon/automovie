import type { IAutoMovieMotionHumanTargetGridBetween } from "./IAutoMovieMotionHumanTargetGridBetween";

export interface IAutoMovieMotionHumanTargetGridSavedBetween extends Omit<
  IAutoMovieMotionHumanTargetGridBetween,
  "type"
> {
  type?: never;
}
