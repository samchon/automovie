import type { IMotionProfileTransferInterval } from "./IMotionProfileTransferInterval";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";

/** The blocked interval between two feasible boundary profiles, earlier end first. */
export function orderMotionTransferInterval(
  a: IMotionTransferSolution,
  b: IMotionTransferSolution,
): IMotionProfileTransferInterval {
  return a.end < b.end ? { left: a, right: b } : { left: b, right: a };
}
