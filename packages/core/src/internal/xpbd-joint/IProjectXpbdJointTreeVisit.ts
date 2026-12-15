import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";

/**
 * A joint of the tree with its parent and child nodes.
 */
export interface IProjectXpbdJointTreeVisit {
  /**
   * The joint.
   */
  joint: AutoMovieCoreXpbdJoint;

  /**
   * Its parent body.
   */
  parent: AutoMovieCoreXpbdBody;

  /**
   * Its child body.
   */
  child: AutoMovieCoreXpbdBody;

  /**
   * The place of the joint into its parent body; -1 at the tree's root.
   */
  above: number;
}
