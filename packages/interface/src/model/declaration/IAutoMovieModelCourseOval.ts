/**
 * A closed course of two equal straights joined by two half circles, square to
 * the `+Y` of the repeat's frame with its middle there: a racecourse.
 *
 * It starts on the `-X` side, where the straight toward `+Z` begins, and runs
 * with its middle on the left. Each copy's frame is turned about `+Y` until `+Z`
 * runs along the course. A lap of one full circle has no straights. It is the closed
 * `path` of those four pieces, named by its lap.
 */
export interface IAutoMovieModelCourseOval {
  /** Discriminator. */
  type: "oval";

  /**
   * Length once round, metres, at least the full circle of `radius`.
   *
   * @exclusiveMinimum 0
   */
  lap: number;

  /**
   * Radius of both turns, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * How long a copy is that lies on the course with both of its ends, metres, as a `path`
   * states it. Absent, a copy lies on it with its own origin alone.
   *
   * @exclusiveMinimum 0
   */
  link?: number;
}
