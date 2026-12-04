import { HumanArmSeed } from "../../../posture/internal/HumanArmSeed";
import { HumanArmTrajectoryKnots } from "../../../posture/internal/HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryReading } from "../solver/IHumanArmTrajectoryReading";
import type { IHumanArmTrajectoryStretchKnots } from "./IHumanArmTrajectoryStretchKnots";

/**
 * A solve's end: its knots, their coordinates and their reading on the frame
 * grid.
 */
export interface IHumanArmTrajectoryStretchSolution extends IHumanArmTrajectoryStretchKnots {
  /*
   * Each arm's coordinates at each knot.
   */
  x: number[][][];

  /*
   * Each arm's velocity and acceleration at each knot, the optimiser's.
   */
  rates?: HumanArmTrajectoryKnots.IRates;

  /*
   * Exact hold positions carried through refinement and pacing.
   */
  pinned?: HumanArmSeed.IHolds;

  /*
   * The optimiser's last evaluation.
   */
  evaluation: HumanArmTrajectoryModel.IEvaluation;

  /*
   * The penalty it reached.
   */
  penalty: number;

  /*
   * The played interpolant's frame-grid reading.
   */
  played: IHumanArmTrajectoryReading;
}
