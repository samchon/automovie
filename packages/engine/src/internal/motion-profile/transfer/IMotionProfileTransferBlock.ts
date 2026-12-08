import type { IMotionProfileTransferInterval } from "./IMotionProfileTransferInterval";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";

export interface IMotionProfileTransferBlock {
  fastest: IMotionTransferSolution;
  blocked: readonly IMotionProfileTransferInterval[];
}
