/** The tool presented ahead of the shoulder, as a blade is aimed. */
export interface IAutoMovieMotionHumanGraspUseAhead {
  /** Discriminant of the place ahead of the shoulder. */
  type: "ahead";

  /** Never present: the place ahead names no body region. */
  region?: never;
}
