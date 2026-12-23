import type { IAutoMovieMotionHumanClaspMounted } from "./IAutoMovieMotionHumanClaspMounted";

/**
 * A mounted clasp saved before the carrier mode was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspSavedMounted extends Omit<
  IAutoMovieMotionHumanClaspMounted,
  "type"
> {
  /** Absent: the supplied `on` identifies the mounted clasp. */
  type?: never;
}
