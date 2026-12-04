import type { ITurn } from "../EquineHeadReach";

/**
 * The head channel's turns and share.
 */
export interface IHead {
  /*
   * The full turns.
   */
  turn: ITurn;

  /*
   * The share shown, 0 to 1.
   */
  share: number;
}
