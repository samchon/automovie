import type { IState as IOperateLongInsertTrajectoryState } from "./IState";
import type { Kind as OperateLongInsertTrajectoryKind } from "./Kind";

/**
 * One segment of the trajectory.
 */
export interface ISegment {
  /**
   * What moves.
   */
  kind: OperateLongInsertTrajectoryKind;

  /**
   * The state it starts in.
   */
  from: IOperateLongInsertTrajectoryState;

  /**
   * The state it ends in.
   */
  to: IOperateLongInsertTrajectoryState;
}
