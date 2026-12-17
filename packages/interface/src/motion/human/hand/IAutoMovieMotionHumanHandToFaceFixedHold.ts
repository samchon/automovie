/** A hold of fixed seconds. */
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
