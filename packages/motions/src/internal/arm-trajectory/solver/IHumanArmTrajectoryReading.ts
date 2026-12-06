
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";

/**
 * An arms' trajectory read on the frame grid as it is played back
 * (`readHumanArmTrajectoryAdmission`).
 */
export interface IHumanArmTrajectoryReading {
  /**
   * Each arm's coordinates at each grid instant, the interpolant's.
   */
  x: number[][][];

  /**
   * The model's evaluation of them on the grid's context.
   */
  evaluation: IHumanArmTrajectoryModelEvaluation;
}
