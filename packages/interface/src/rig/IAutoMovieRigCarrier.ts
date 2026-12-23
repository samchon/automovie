/**
 * A link whose place follows from the ends that bear it.
 *
 * Its limits hold for every motion of the rig, whatever asks for it.
 */
export interface IAutoMovieRigCarrier {
  /** The link. */
  readonly link: string;

  /**
   * Ends that can bear it.
   *
   * @minItems 1
   */
  readonly ends: readonly string[];

  /**
   * Greatest speed over its support, metres per second. Absent, no limit is
   * stated and none is assumed. The same holds for the other limits.
   *
   * @exclusiveMinimum 0
   */
  readonly speed?: number;

  /**
   * Greatest acceleration, metres per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly acceleration?: number;

  /**
   * Greatest braking, metres per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly braking?: number;

  /**
   * Greatest turn about the vertical, degrees per second.
   *
   * @exclusiveMinimum 0
   */
  readonly turn?: number;

  /**
   * Greatest change of that turn, degrees per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly turnAcceleration?: number;

  /**
   * Greatest turn about the direction of travel, degrees per second.
   *
   * @exclusiveMinimum 0
   */
  readonly roll?: number;

  /**
   * Greatest mechanical power of all its joints together, watts.
   *
   * @exclusiveMinimum 0
   */
  readonly power?: number;
}
