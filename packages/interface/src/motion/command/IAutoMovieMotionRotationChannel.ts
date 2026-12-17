/** A named rotation quantity on one subject. */
export interface IAutoMovieMotionRotationChannel {
  /** The quantity carried by this channel. */
  readonly type: "rotation";

  /**
   * Subject identity in this composition.
   *
   * @minLength 1
   */
  readonly entity: string;

  /**
   * Component name on that subject.
   *
   * @minLength 1
   */
  readonly name: string;

  /**
   * Input frame of the rotation.
   *
   * @minLength 1
   */
  readonly fromFrame: string;

  /**
   * Destination frame of the rotation.
   *
   * @minLength 1
   */
  readonly toFrame: string;
}
