import type { IHumanArmTrajectoryKnotRates } from "../IHumanArmTrajectoryKnotRates";

import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../human-arm-trajectory-model/IEvaluation";

/**
 * An optimised trajectory: its waypoints, their reading and the coefficient.
 */
export interface IOptimised {
  /**
   * Each arm's coordinates at each waypoint.
   */
  x: number[][][];

  /**
   * Each arm's velocity and acceleration at each knot, where the waypoints
   * are knots on a finer frame grid; absent where they are read themselves.
   */
  rates?: IHumanArmTrajectoryKnotRates;

  /**
   * Their reading, which admits or refuses the path played.
   */
  evaluation: IHumanArmTrajectoryModelEvaluation;

  /**
   * The merit coefficient the solve ended at.
   */
  penalty: number;
}
