/**
 * A site the seed draws within a radius.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchSiteDraw {
  /** Discriminant of the seeded draw. */
  type: "draw";

  /** The radius the seed draws the place within, metres, uniform over the disc. */
  draw: number;
}
