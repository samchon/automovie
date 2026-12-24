/**
 * The tool's working point brought to the performer's own mouth.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGraspUseMouth {
  /** Discriminant of the place at the mouth. */
  type: "mouth";

  /** Never present: the mouth place names no other body region. */
  region?: never;
}
