/** A named joint quantity on one subject. */
export interface IAutoMovieMotionJointChannel {
  /** The quantity carried by this channel. */
  readonly type: "joint";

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
   * Joint convention and parent frame for flexion, abduction and twist in degrees.
   *
   * @minLength 1
   */
  readonly frame: string;
}
