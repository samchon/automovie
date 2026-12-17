import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/**
 * The head channel's turns and share.
 */
export interface IEquineExpressionPoseHead {
  /**
   * The full turns.
   */
  turn: IEquineHeadReachTurn;

  /**
   * The share shown, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  share: number;
}
