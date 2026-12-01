import type { IAutoMovieMotionHumanTimingScaledPause } from "./IAutoMovieMotionHumanTimingScaledPause";

export interface IAutoMovieMotionHumanTimingSavedScaledPause extends Omit<
  IAutoMovieMotionHumanTimingScaledPause,
  "type"
> {
  type?: never;
}
