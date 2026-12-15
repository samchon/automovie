import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import type { IMotionProfileTransferBlock } from "./IMotionProfileTransferBlock";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import { createConstantMotionTransfer } from "./createConstantMotionTransfer";
import { durationTransferProfile } from "./durationTransferProfile";

/** Reuse a known extremal boundary or solve the selected longer interval. */
export function prepareMotionTransferAtDuration(
  joint: Profile.ITransferJoint,
  block: IMotionProfileTransferBlock,
  duration: number,
): IMotionTransferSolution | undefined {
  if (duration === block.fastest.end) return block.fastest;
  for (const { left, right } of block.blocked) {
    if (duration === left.end) return left;
    if (duration === right.end) return right;
  }
  const { from, to } = joint;
  if (from.acceleration === 0 && to.acceleration === 0 && from.rate === to.rate &&
      to.value - from.value === from.rate * duration)
    return createConstantMotionTransfer(joint, duration);
  return durationTransferProfile(joint, duration);
}
