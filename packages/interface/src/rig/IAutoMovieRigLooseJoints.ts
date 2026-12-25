/**
 * Joints of the rig that swing by weight and inertia where a body of a staging simulates
 * them. Anywhere else they are led like all others.
 *
 * Their stiffness, damping and friction are those of their coordinates.
 */
export interface IAutoMovieRigLooseJoints {
  /** The variant. */
  readonly type: "joints";

  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * The joints.
   *
   * @minItems 1
   */
  readonly joints: readonly string[];
}
