/**
 * A fixed length of line out.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTetherFree {
  /** The discriminant. */
  kind: "free";

  /** The line out, metres. */
  metres: number;
}
