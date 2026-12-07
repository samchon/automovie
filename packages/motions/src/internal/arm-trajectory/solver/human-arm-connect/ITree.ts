import type { INode as IHumanArmConnectNode } from "./INode";

/**
 * A tree.
 */
export interface ITree {
  /**
   * Its states.
   */
  nodes: IHumanArmConnectNode[];

  /**
   * Whether the tree grows from the start, forward in time.
   */
  forward: boolean;
}
