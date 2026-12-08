/**
 * A state of a tree.
 */
export interface INode {
  /**
   * The configuration.
   */
  q: number[];

  /**
   * Its parent's index; -1 at the tree's root.
   */
  parent: number;
}
