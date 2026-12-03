import type { IAutoMovieMotionHumanTimingTravel } from "./IAutoMovieMotionHumanTimingTravel";

/** {@link IAutoMovieMotionHumanTimingTravel} as saved before its `type` tag. */
export interface IAutoMovieMotionHumanTimingSavedTravel extends Omit<
  IAutoMovieMotionHumanTimingTravel,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
