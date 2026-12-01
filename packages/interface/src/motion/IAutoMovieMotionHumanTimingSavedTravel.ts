import type { IAutoMovieMotionHumanTimingTravel } from "./IAutoMovieMotionHumanTimingTravel";

export interface IAutoMovieMotionHumanTimingSavedTravel extends Omit<
  IAutoMovieMotionHumanTimingTravel,
  "type"
> {
  type?: never;
}
