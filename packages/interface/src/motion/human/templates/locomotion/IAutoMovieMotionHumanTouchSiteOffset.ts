/**
 * A site stated as an offset in the region's surface.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchSiteOffset {
  /** Discriminant of the stated offset. */
  type: "offset";

  /** Along the surface toward the head, metres; 0 when absent. */
  up?: number;

  /** To the right of someone facing the surface, metres; 0 when absent. */
  out?: number;
}
