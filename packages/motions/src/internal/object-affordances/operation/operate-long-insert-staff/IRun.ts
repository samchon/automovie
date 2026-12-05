import type { IRange as IOperateLongInsertTrajectoryRange } from "../operate-long-insert-trajectory/IRange";

/**
 * The staff's grippable run behind its working point, with its width across.
 */
export interface IRun extends IOperateLongInsertTrajectoryRange {
  /**
   * The grip's width across, metres.
   */
  width: number;
}
