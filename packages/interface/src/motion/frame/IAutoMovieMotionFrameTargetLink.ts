/**
 * A link of an entity's rig: a humanoid bone, or a link of any articulated
 * rig.
 */
export interface IAutoMovieMotionFrameTargetLink {
  /** The variant. */
  type: "link";

  /** The entity's subject; the acting performer when absent. */
  entity?: string;

  /** The link id: an `AutoMovieHumanoidBone` for a performer. */
  link: string;
}
