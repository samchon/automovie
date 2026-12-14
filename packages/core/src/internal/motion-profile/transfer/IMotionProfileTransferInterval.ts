import type { IMotionTransferSolution } from "./IMotionTransferSolution";

/** A blocked transfer-duration interval between feasible profiles. */
export interface IMotionProfileTransferInterval {
  left: IMotionTransferSolution;
  right: IMotionTransferSolution;
}
