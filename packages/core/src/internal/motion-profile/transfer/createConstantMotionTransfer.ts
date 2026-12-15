import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import type { IMotionTransferSolution } from "./IMotionTransferSolution";
import { buildTransferSolution } from "./buildTransferSolution";

/** A zero-time identity or an unforced constant-velocity interval. */
export function createConstantMotionTransfer(
  joint: Profile.ITransferJoint,
  duration: number,
): IMotionTransferSolution | undefined {
  return buildTransferSolution(
    joint,
    [0, 0, 0, duration, 0, 0, 0],
    "UDDU",
    "NONE",
    0,
    joint.rate,
    -joint.rate,
    joint.acceleration,
    -joint.acceleration,
    duration,
  );
}
