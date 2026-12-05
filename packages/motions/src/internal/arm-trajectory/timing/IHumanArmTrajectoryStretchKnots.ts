
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * The knots a solve stands on.
 */
export interface IHumanArmTrajectoryStretchKnots {
  /**
   * The knots' indices on the frame grid, ascending, its first and last
   * included.
   */
  knots: number[];

  /**
   * The problem on the knots' seconds.
   */
  problem: IHumanArmTrajectoryProblem;

  /**
   * Its context.
   */
  context: IHumanArmTrajectoryModelContext;
}
