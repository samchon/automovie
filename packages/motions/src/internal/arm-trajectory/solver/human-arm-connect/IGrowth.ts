import type { GrowState as HumanArmConnectGrowState } from "./GrowState";
import type { INode as IHumanArmConnectNode } from "./INode";

/**
 * What growing a tree did, and the state it adds.
 */
export interface IGrowth {
  /**
   * `REACHED`, `ADVANCED` or `TRAPPED`.
   */
  state: HumanArmConnectGrowState;

  /**
   * The added state; none when trapped.
   */
  node?: IHumanArmConnectNode;
}
