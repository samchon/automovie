import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A shin's front, at a share of the way from knee to ankle: a round kick's
 * striking surface.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorShin {
  /** The variant's tag. */
  type: "shin";
  /** The shin. */
  side: AutoMovieHumanSide;
  /** The share from the knee (0) to the ankle (1); 0.7 when absent. */
  at?: number;
}
