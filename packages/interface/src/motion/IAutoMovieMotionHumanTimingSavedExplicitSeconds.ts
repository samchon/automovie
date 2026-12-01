import type { IAutoMovieMotionHumanTimingExplicitSeconds } from "./IAutoMovieMotionHumanTimingExplicitSeconds";

export interface IAutoMovieMotionHumanTimingSavedExplicitSeconds extends Omit<
  IAutoMovieMotionHumanTimingExplicitSeconds,
  "type"
> {
  type?: never;
}
