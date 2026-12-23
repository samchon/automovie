/**
 * A stated speed at contact.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachSpeed {
  /** The variant's tag: `speed`. */
  type: "speed";
  /**
   * The speed at contact, metres per second; positive.
   *
   * @exclusiveMinimum 0
   */
  speed: number;
}
