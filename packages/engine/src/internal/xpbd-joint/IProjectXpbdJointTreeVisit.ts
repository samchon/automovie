import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

/**
 * A joint of the tree with its parent and child nodes.
 */
export interface IProjectXpbdJointTreeVisit {
  /**
   * The joint.
   */
  joint: AutoMovieEngineXpbdJoint;

  /**
   * Its parent body.
   */
  parent: AutoMovieEngineXpbdBody;

  /**
   * Its child body.
   */
  child: AutoMovieEngineXpbdBody;

  /**
   * The place of the joint into its parent body; -1 at the tree's root.
   */
  above: number;
}
