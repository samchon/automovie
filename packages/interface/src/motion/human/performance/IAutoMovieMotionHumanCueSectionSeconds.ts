/**
 * Sections cued at authored film seconds, one per section in order.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanCueSectionSeconds {
  /** Discriminant of section timing by film seconds. */
  type: "seconds";
  /**
   * Nondecreasing, nonnegative film seconds. Equal seconds cue sections
   * together.
   */
  times: readonly number[];

  /** Never present: seconds timing states no path distances. */
  distances?: never;

  /** Never present: seconds timing has no wave start. */
  start?: never;

  /** Never present: seconds timing has no propagation speed. */
  speed?: never;
}
