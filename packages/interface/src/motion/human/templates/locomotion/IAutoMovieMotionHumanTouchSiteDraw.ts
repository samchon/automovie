/** A site the seed draws within a radius. */
export interface IAutoMovieMotionHumanTouchSiteDraw {
  /** Discriminant of the seeded draw. */
  type: "draw";

  /** The radius the seed draws the place within, metres, uniform over the disc. */
  draw: number;
}
