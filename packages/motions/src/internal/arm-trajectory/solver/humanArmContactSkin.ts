import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import type { HumanArmPart } from "../kinematics/HumanArmPart";

/**
 * Extra compression beyond the neutral contact, in metres.
 * A hand placement pins the end of its forearm against the same support.
 * Both probe directions and the solid pair must clear it with zero extra
 * compression. An explicit rest imposes that constraint on any segment.
 */
export function humanArmContactSkin(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  segment: HumanArmPart,
  part: number,
  declared: boolean,
): number {
  if (declared) return 0;
  return segment === "lowerArm" && frame.resting.includes(part)
    ? 0
    : HUMAN_ARM_TRAJECTORY_DEPTH;
}
