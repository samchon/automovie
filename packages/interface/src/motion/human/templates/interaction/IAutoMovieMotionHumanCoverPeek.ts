import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * Lean the head out past a wall's end and back, the feet behind the end.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCoverPeek {
  /** Discriminant: a corner peek. */
  kind: "peek";

  /** Subject of the fixed wall prop. */
  wall: string;

  /** Id of its `face` surface affordance. */
  face: string;

  /** The end of the face peeked past, as seen facing the face. */
  side: AutoMovieHumanSide;

  /** How far the head crosses the end's plane, metres; 0.12 m when absent. */
  exposure?: number;

  /**
   * Seconds the head holds out, between the lean out and the lean back. Uses
   * `cover.hold` (0.33 s) when absent.
   */
  hold?: number;
}
