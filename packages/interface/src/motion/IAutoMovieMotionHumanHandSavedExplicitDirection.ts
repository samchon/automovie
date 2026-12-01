import type { IAutoMovieMotionHumanHandExplicitDirection } from "./IAutoMovieMotionHumanHandExplicitDirection";

export interface IAutoMovieMotionHumanHandSavedExplicitDirection extends Omit<
  IAutoMovieMotionHumanHandExplicitDirection,
  "type"
> {
  type?: never;
}
