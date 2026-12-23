import type { IAutoMovieMotionHumanClaspPropContact } from "./IAutoMovieMotionHumanClaspPropContact";

/**
 * A prop contact hold saved before the hold was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspSavedPropContact extends Omit<
  IAutoMovieMotionHumanClaspPropContact,
  "type"
> {
  /** Absent: the supplied `contact` identifies the contact hold. */
  type?: never;
}
