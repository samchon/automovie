import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";

/**
 * The knots a solve stands on.
 */
export interface IHumanArmTrajectoryStretchKnots {
  /*
   * The knots' indices on the frame grid, ascending, its first and last
   * included.
   */
  knots: number[];

  /*
   * The problem on the knots' seconds.
   */
  problem: HumanArmTrajectory.IProblem;

  /*
   * Its context.
   */
  context: HumanArmTrajectoryModel.IContext;
}
