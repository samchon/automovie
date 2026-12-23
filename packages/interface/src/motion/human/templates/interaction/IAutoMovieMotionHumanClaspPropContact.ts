/**
 * A hand's hold on one contact of a prop.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspPropContact {
  /** Discriminant of the prop contact hold. */
  type: "contact";

  /** The prop's subject id. */
  subject: string;

  /** The prop's contact held, as a led horse's lead. */
  contact: string;

  /** Never present: a contact hold names no partner bone. */
  bone?: never;
}
