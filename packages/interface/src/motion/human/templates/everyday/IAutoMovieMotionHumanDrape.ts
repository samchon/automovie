import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A limp body laid across a saddle and carried: face down over the seat, folded
 * at the hips as far as they go, the head and arms hanging down one side and
 * the legs down the other, resting where its centre of mass lies over the
 * seat, carried by the carrier's contact. The act ends lying.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanDrape {
  /** The carrier's subject id. */
  on: string;

  /** The carrier contact the body lies across, as the saddle's `seat`. */
  frame: string;

  /**
   * The carrier's side the head and arms hang on; its left, the near side, when
   * absent.
   */
  head?: AutoMovieHumanSide;

  /**
   * How long the body is carried after it is laid, seconds; above 0.
   *
   * @exclusiveMinimum 0
   */
  duration: number;

  /**
   * Seconds it takes to come to lie across from the entry, above 0; 0.6 when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  lay?: number;
}
