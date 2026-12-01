import type { IAutoMovieMotionHumanHandBetweenDirection } from "./IAutoMovieMotionHumanHandBetweenDirection";

export interface IAutoMovieMotionHumanHandSavedBetweenDirection extends Omit<
  IAutoMovieMotionHumanHandBetweenDirection,
  "type"
> {
  type?: never;
}
