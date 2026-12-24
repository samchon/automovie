/**
 * One limited angular coordinate in a joint's parent frame.
 *
 * The parent-frame axis is unique within the joint. Physical limits are ordered
 * radians within [-pi, pi]. Motor stiffness and damping are nonnegative,
 * maximum torque positive. An absent passiveDamping is zero.
 */
export interface IAutoMoviePhysicalJointAxis {
  /** Unique angular coordinate in the joint frame. */
  axis: "x" | "y" | "z";

  /** Inclusive lower radians, at least -pi. */
  minimum: number;

  /** Inclusive upper radians, at most pi. */
  maximum: number;

  /** PD stiffness in N m/rad. */
  stiffness: number;

  /** PD damping in N m s/rad. */
  damping: number;

  /**
   * Passive joint friction, N m s/rad, retained at zero tracking strength;
   * defaults to zero.
   */
  passiveDamping?: number;

  /**
   * Positive maximum motor torque, N m; toward the axis maximum when
   * `reverseTorque` is given, both ways otherwise.
   *
   * @exclusiveMinimum 0
   */
  maximumTorque: number;

  /**
   * Positive maximum motor torque toward the axis minimum, N m, where it
   * differs from `maximumTorque`, as a joint's extensors and flexors differ.
   *
   * @exclusiveMinimum 0
   */
  reverseTorque?: number;

  /** Provider's authoring coordinate, for honest ROM correspondence. */
  channel: string;
}
