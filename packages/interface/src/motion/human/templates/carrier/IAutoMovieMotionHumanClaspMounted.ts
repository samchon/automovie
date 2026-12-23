import type { IAutoMovieMotionHumanClasp } from "../interaction/IAutoMovieMotionHumanClasp";

/**
 * A clasp held while riding a carrier's contact.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanClaspMounted
  extends IAutoMovieMotionHumanClasp.IBase {
  /** Discriminant of the mounted clasp. */
  type: "mounted";

  /** The carrier the body rides. */
  on: string;

  /** The carrier contact the body is carried by. */
  frame: string;
}
