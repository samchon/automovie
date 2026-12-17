/** A named transform quantity on one subject. */
export interface IAutoMovieMotionTransformChannel {
  /** The quantity carried by this channel. */
  readonly type: "transform";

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
   * Input frame of the rigid transform.
   *
   * @minLength 1
   */
  readonly fromFrame: string;

  /**
   * Destination frame for position in metres and orientation.
   *
   * @minLength 1
   */
  readonly toFrame: string;
}
