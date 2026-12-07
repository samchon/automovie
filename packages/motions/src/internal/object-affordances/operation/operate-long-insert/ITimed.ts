import type { IState as IOperateLongInsertTrajectoryState } from "../operate-long-insert-trajectory/IState";
import type { IPlanned } from "./IPlanned";

/**
 * A planned segment on the clock: where it starts and ends in seconds, its
 * length as the easing reads it, and the differences between its ends.
 */
export interface ITimed extends IPlanned {
  start: number;
  end: number;
  span: number;
  from: IOperateLongInsertTrajectoryState;
  dx: number;
  duA: number;
  duB: number;
  dslide: number;
}
