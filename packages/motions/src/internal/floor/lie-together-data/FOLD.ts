import type { ArmBone as LieTogetherDataArmBone } from "./ArmBone";

/**
 * The lower arm's fold as the body settles, clinical degrees: the upper arm
 * forward and the elbow bent, the hand up before the face, so the arm a body
 * lies on stays out of the partner (provisional).
 */
export const FOLD: Readonly<Record<LieTogetherDataArmBone, readonly [number, number, number]>> = {
  upper: [90, 0, 0],
  lower: [140, 0, 0],
};
