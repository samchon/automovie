import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A knee's front.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorKnee {
  /** The variant's tag. */
  type: "knee";
  /** The knee. */
  side: AutoMovieHumanSide;
}
