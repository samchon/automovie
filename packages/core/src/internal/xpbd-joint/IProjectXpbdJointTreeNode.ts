import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/**
 * One node of the elimination: a body or a joint.
 */
export interface IProjectXpbdJointTreeNode {
  /**
   * Its diagonal block, reduced by its eliminated children.
   */
  matrix: number[][];

  /**
   * Its right-hand side, reduced likewise.
   */
  right: number[];

  /**
   * Its parent node's index; -1 at a root.
   */
  parent: number;

  /**
   * Its block to the parent node, its rows by the parent's columns.
   */
  coupling: number[][];

  /**
   * The body a body node moves; absent for a joint.
   */
  body?: AutoMovieCoreXpbdBody;

  /**
   * A body node's own mass block, before elimination; absent for a joint.
   */
  mass?: number[][];
}
