import type { IJumpPushArmsArm } from "./IJumpPushArmsArm";
import type { IJumpPushPhase } from "./IJumpPushPhase";
import { JUMP_JOINTS_SHOULDER_PER_ELBOW } from "./JUMP_JOINTS_SHOULDER_PER_ELBOW";
import { JUMP_JOINTS_TAKEOFF } from "./JUMP_JOINTS_TAKEOFF";
import { STAND_ELBOW } from "./STAND_ELBOW";

/**
 * One arm's readers, of its entered shoulder flexion and its rate, and of its
 * entered elbow flexion, absent when the entry has no elbow, and its rate.
 */
export function prepareJumpPushArm(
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
