/**
 * Kick a closed door open at its latch side.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCoverBreach {
  /** Discriminant: a door breach. */
  kind: "breach";

  /** Subject of the hinged door prop. */
  door: string;
}
