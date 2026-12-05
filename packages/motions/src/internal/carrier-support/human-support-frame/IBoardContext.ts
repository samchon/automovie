import type { IAtContext as IHumanSupportFrameAtContext } from "./IAtContext";

/**
 * What `HumanSupportFrame.board` reads of an action's context: the support
 * frames and the action's start.
 */
export interface IBoardContext extends IHumanSupportFrameAtContext {
  /**
   * Film second of the action's time zero.
   */
  offset: number;
}
