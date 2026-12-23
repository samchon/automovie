import type { IAutoMovieMotionHumanScheduledInstantFilm } from "./IAutoMovieMotionHumanScheduledInstantFilm";
import type { IAutoMovieMotionHumanScheduledInstantReference } from "./IAutoMovieMotionHumanScheduledInstantReference";

/**
 * A tagged instant, the form scheduling reads once a bare number becomes
 * `film` and a saved untagged reference becomes `reference`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanScheduledInstantSource =
  | IAutoMovieMotionHumanScheduledInstantFilm
  | IAutoMovieMotionHumanScheduledInstantReference;
