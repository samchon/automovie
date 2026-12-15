import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/**
 * One joint of the prepared tree with its child body.
 */
export interface IProjectXpbdJointTreeJoint {
  /**
   * Its child body.
   */
  body: AutoMovieCoreXpbdBody;

  /**
   * The joint's node.
   */
  index: number;

  /**
   * The joint's parent node; -1 at the fixed base.
   */
  parent: number;
}
