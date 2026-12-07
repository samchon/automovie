import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type {
  HumanArmSwingAngles,
} from "../arm-trajectory/swing/HumanArmSwingAngles";
import {
  prepareSwingHumanArmTrajectory,
} from "../arm-trajectory/swing/prepareSwingHumanArmTrajectory";
import { JUMP_ARMS } from "./JUMP_ARMS";
import { prepareRanged } from "./prepareRanged";

/**
 * Prepare the arm clearance hints over a fixed push or landing phase.
 */
export function prepareJumpGroundPostureTrajectory(
  body: IAutoMovieMotionHumanBody,
  start: number,
  end: number,
  phase: "left" | "right" | "landing",
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  pitch?: (t: number) => number,
): (t: number) => HumanArmSwingAngles {
  const ranged: ReturnType<typeof prepareRanged> = prepareRanged(body, phase);
  return prepareSwingHumanArmTrajectory(
    body,
    start,
    end,
    pitch === undefined
      ? (t: number): IAutoMovieMotionHumanPosture => ranged(posture(t))
      : (t: number): IAutoMovieMotionHumanPosture =>
          ranged(posture(t), pitch(t)),
    JUMP_ARMS,
  );
}
