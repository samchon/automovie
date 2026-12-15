import type { IAutoMovieMotionHumanClaspPropContact } from "./IAutoMovieMotionHumanClaspPropContact";

/** A prop contact hold saved before the hold was tagged. */
export interface IAutoMovieMotionHumanClaspSavedPropContact extends Omit<
  IAutoMovieMotionHumanClaspPropContact,
  "type"
> {
  /** Absent: the supplied `contact` identifies the contact hold. */
  type?: never;
}
