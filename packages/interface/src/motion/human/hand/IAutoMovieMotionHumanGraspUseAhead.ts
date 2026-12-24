/**
 * The tool presented ahead of the shoulder, as a blade is aimed.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGraspUseAhead {
  /** Discriminant of the place ahead of the shoulder. */
  type: "ahead";

  /** Never present: the place ahead names no body region. */
  region?: never;
}
