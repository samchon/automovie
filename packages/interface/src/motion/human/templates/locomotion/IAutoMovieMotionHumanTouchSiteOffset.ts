/** A site stated as an offset in the region's surface. */
export interface IAutoMovieMotionHumanTouchSiteOffset {
  /** Discriminant of the stated offset. */
  type: "offset";

  /** Along the surface toward the head, metres; 0 when absent. */
  up?: number;

  /** To the right of someone facing the surface, metres; 0 when absent. */
  out?: number;
}
