import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../human-arm-trajectory-model/IEvaluation";

/**
 * An iterate's reading for the loop: the model's, whose rows form one
 * constraint.
 */
export interface IReading extends IHumanArmTrajectoryModelEvaluation {
  /**
   * The rows' violations summed, millimetres.
   */
  violations: readonly [number];

  /** The iterate's coordinates on the grid used to evaluate it. */
  coordinates: number[][][];
}
