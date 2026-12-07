
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import type { IHumanArmTrajectoryReading } from "../solver/IHumanArmTrajectoryReading";
import type { IHumanArmTrajectoryStretchKnots } from "./IHumanArmTrajectoryStretchKnots";
import type { IHolds as IHumanArmSeedHolds } from "../clearance/human-arm-seed/IHolds";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";

/**
 * A solve's end: its knots, their coordinates and their reading on the frame
 * grid.
 */
export interface IHumanArmTrajectoryStretchSolution extends IHumanArmTrajectoryStretchKnots {
  /**
   * Each arm's coordinates at each knot.
   */
  x: number[][][];

  /**
   * Each arm's velocity and acceleration at each knot, the optimiser's.
   */
  rates?: IHumanArmTrajectoryKnotRates;

  /**
   * Exact hold positions carried through refinement and pacing.
   */
  pinned?: IHumanArmSeedHolds;

  /**
   * The optimiser's last evaluation.
   */
  evaluation: IHumanArmTrajectoryModelEvaluation;

  /**
   * The penalty it reached.
   */
  penalty: number;

  /**
   * The played interpolant's frame-grid reading.
   */
  played: IHumanArmTrajectoryReading;
}
