import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../human-arm-trajectory-model/IEvaluation";

/**
 * An iterate's reading for the loop: the model's, with its greatest
 * violation.
 */
export interface IReading extends IHumanArmTrajectoryModelEvaluation {
  /**
   * The worst violation past its slack (`IWorst.value`).
   */
  greatest: number;

  /** The iterate's coordinates on the grid used to evaluate it. */
  coordinates: number[][][];
}
