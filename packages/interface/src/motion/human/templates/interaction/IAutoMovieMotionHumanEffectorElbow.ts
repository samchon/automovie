import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * An elbow's point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorElbow {
  /** The variant's tag. */
  type: "elbow";
  /** The elbow. */
  side: AutoMovieHumanSide;
}
