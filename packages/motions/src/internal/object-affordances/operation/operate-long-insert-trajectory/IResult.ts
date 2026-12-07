import type { IState as IOperateLongInsertTrajectoryState } from "./IState";
import type { ISegment as IOperateLongInsertTrajectorySegment } from "./ISegment";

/**
 * The trajectory.
 */
export interface IResult {
  /**
   * The presentation: the working point at the mouth, at the first stance.
   */
  presented: IOperateLongInsertTrajectoryState;

  /**
   * The segments after the presentation, in order.
   */
  segments: IOperateLongInsertTrajectorySegment[];
}
