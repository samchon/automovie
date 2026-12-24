/**
 * Sections cued by a wave travelling along the authored path: each section
 * fires at `from + distance / speed`.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanCueSectionMetres {
  /** Discriminant of section timing by path distance. */
  type: "metres";

  /** Never present: distance timing states no film seconds. */
  times?: never;
  /**
   * Nondecreasing nonnegative distances in metres along the path. Equal marks
   * cue sections together.
   */
  distances: readonly number[];
  /**
   * Nonnegative film second when the wave reaches the path origin.
   *
   * @minimum 0
   */
  start: number;
  /**
   * Positive propagation speed in metres per second.
   *
   * @exclusiveMinimum 0
   */
  speed: number;
}
