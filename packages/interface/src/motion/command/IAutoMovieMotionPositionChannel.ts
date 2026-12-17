/** A named position quantity on one subject. */
export interface IAutoMovieMotionPositionChannel {
  /** The quantity carried by this channel. */
  readonly type: "position";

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
   * Frame in which coordinates are expressed in metres.
   *
   * @minLength 1
   */
  readonly frame: string;
}
