/**
 * A hold of fixed seconds.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandToFaceFixedHold {
  /** Discriminator: fixed seconds. */
  type: "seconds";

  /**
   * The seconds at the face after the repetitions, at least 0.
   *
   * @minimum 0
   */
  duration: number;

  /** Absent from a fixed hold. */
  between?: never;
}
