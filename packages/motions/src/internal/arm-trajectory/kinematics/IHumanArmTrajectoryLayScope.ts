
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";

/**
 * The trajectory a transport is laid into and what it is read on.
 */
export interface IHumanArmTrajectoryLayScope {
  /**
   * The context of the trajectory's waypoints.
   */
  context: IHumanArmTrajectoryModelContext;

  /**
   * The problem as read (in the mirror image where the first arm is left).
   */
  read: IHumanArmTrajectoryProblem;

  /**
   * The trajectory's coordinates, each arm's at each waypoint, written into.
   */
  x: number[][][];

  /**
   * The waypoints' times.
   */
  times: readonly number[];
}
