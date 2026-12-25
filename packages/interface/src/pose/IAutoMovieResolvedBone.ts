import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Where one link stands in a pose of its rig.
 *
 * `localRotation` is what a renderer sets on the link. Contacts, attachments and solvers
 * read the world fields. World means model space after the place of the root, in metres.
 * Parents stand before their children.
 */
export interface IAutoMovieResolvedBone {
  /** Id of the link. */
  bone: string;

  /**
   * The one it hangs on, which stands before it. `null` for the one that hangs on none. Absent
   * where whoever resolved it tells nothing of it.
   */
  parent?: string | null;

  /**
   * Rotation against the link it hangs on: that of its joint at rest times its turn in
   * the pose.
   */
  localRotation: IAutoMovieQuaternion;

  /** Origin of the link in model space, metres. */
  worldPosition: IAutoMovieVector3;

  /**
   * Orientation of the link in model space, the parent's world rotation times
   * `localRotation`. This is what an attachment rides: fixing a child body's
   * frame in this link's frame, such as a rider in a horse's saddle, parents
   * the two the way a physics joint does.
   */
  worldRotation: IAutoMovieQuaternion;
}
