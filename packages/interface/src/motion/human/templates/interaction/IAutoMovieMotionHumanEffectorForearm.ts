import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A forearm's ulnar edge, at a share of the way from elbow to wrist.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorForearm {
  /** The variant's tag. */
  type: "forearm";
  /** The forearm. */
  side: AutoMovieHumanSide;
  /** The share from the elbow (0) to the wrist (1); 0.5 when absent. */
  at?: number;
}
