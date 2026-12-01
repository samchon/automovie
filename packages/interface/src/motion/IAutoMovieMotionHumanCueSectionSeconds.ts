/** Sections cued at authored film seconds, one per section in order. */
export interface IAutoMovieMotionHumanCueSectionSeconds {
  /** Discriminant of section timing by film seconds. */
  type: "seconds";
  /**
   * Nondecreasing, nonnegative film seconds. Equal seconds cue sections
   * together.
   */
  seconds: readonly number[];

  /** Never present: seconds timing states no path distances. */
  distances?: never;

  /** Never present: seconds timing has no wave start. */
  from?: never;

  /** Never present: seconds timing has no propagation speed. */
  speed?: never;
}
