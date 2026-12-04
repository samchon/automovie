import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";
import { STAND_ELBOW } from "../../compose/locomotion/STAND_ELBOW";
import { JUMP_JOINTS_SHOULDER_PER_ELBOW } from "./JUMP_JOINTS_SHOULDER_PER_ELBOW";
import { JUMP_JOINTS_TAKEOFF } from "./JUMP_JOINTS_TAKEOFF";
import type { IJumpPushPhase } from "./IJumpPushPhase";
import type { IJumpPushArmsArm } from "./IJumpPushArmsArm";
import type { IJumpPushArmsArms } from "./IJumpPushArmsArms";
import type { IJumpPushArmsScope } from "./IJumpPushArmsScope";

/*
 * A jump push's arm tracks (`jumpPush`): each upper arm from its entered
 * flexion and rate to the take-off swing, and each elbow's gap from the jump's
 * elbow rule faded with its rate to none at the take-off, read from the push's
 * entry.
 * Parameter scope: What the push builds its arm tracks from.
 * Returns: The arm readers.
 */
export function prepareJumpPushArms(scope: IJumpPushArmsScope): IJumpPushArmsArms {
  const { entry }: IJumpPushArmsScope = scope;
  const joints: IAutoMovieMotionHumanEntryState["posture"]["joints"] =
    entry.posture.joints;
  const rates: IAutoMovieMotionHumanEntryState["velocity"]["joints"] =
    entry.velocity.joints;
  return {
    left: prepareArm(
      joints.leftUpperArm?.[0] ?? 0,
      rates[AutoMovieEngineBoneIndex.leftUpperArm]?.[0] ?? 0,
      joints.leftLowerArm?.[0],
      rates[AutoMovieEngineBoneIndex.leftLowerArm]?.[0] ?? 0,
    ),
    right: prepareArm(
      joints.rightUpperArm?.[0] ?? 0,
      rates[AutoMovieEngineBoneIndex.rightUpperArm]?.[0] ?? 0,
      joints.rightLowerArm?.[0],
      rates[AutoMovieEngineBoneIndex.rightLowerArm]?.[0] ?? 0,
    ),
  };
}

/*
 * One arm's readers, of its entered shoulder flexion and its rate, and of its
 * entered elbow flexion, absent when the entry has no elbow, and its rate.
 */
function prepareArm(
  from: number,
  rate: number,
  elbow: number | undefined,
  elbowRate: number,
): IJumpPushArmsArm {
  // Sixty degrees minus the entered flexion, preserving the original
  // subtraction.
  const delta: number = JUMP_JOINTS_TAKEOFF - from;
  // The jump's elbow rule is the relaxed elbow plus a third of the
  // shoulder's flexion (`JUMP_JOINTS_SHOULDER_PER_ELBOW`); the entered
  // elbow's gap from it, and that gap's rate, are what the push fades. Both
  // are zero when the entry has no elbow.
  const ruled: number = STAND_ELBOW + from / JUMP_JOINTS_SHOULDER_PER_ELBOW;
  const bend: number = elbow === undefined ? 0 : elbow - ruled;
  const bending: number =
    elbow === undefined
      ? 0
      : elbowRate - rate / JUMP_JOINTS_SHOULDER_PER_ELBOW;
  return {
    rate,
    arm: (phase: IJumpPushPhase): number =>
      from + delta * phase.ratio + rate * phase.carry,
    elbow: (phase: IJumpPushPhase): number =>
      bend * (1 - phase.ratio) + bending * phase.carry,
  };
}
