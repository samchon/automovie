import type { IAutoMovieMotionHumanScheduledInstantFilm } from "./IAutoMovieMotionHumanScheduledInstantFilm";
import type { IAutoMovieMotionHumanScheduledInstantReference } from "./IAutoMovieMotionHumanScheduledInstantReference";

/**
 * A tagged instant, the form scheduling reads once a bare number becomes
 * `film` and a saved untagged reference becomes `reference`.
 */
export type IAutoMovieMotionHumanScheduledInstantSource =
  | IAutoMovieMotionHumanScheduledInstantFilm
  | IAutoMovieMotionHumanScheduledInstantReference;
