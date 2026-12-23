import type { IAutoMovieMotionHumanClaspStanding } from "./IAutoMovieMotionHumanClaspStanding";

/**
 * A standing clasp saved before the carrier mode was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspSavedStanding extends Omit<
  IAutoMovieMotionHumanClaspStanding,
  "type"
> {
  /** Absent: the missing `on` identifies the standing clasp. */
  type?: never;
}
