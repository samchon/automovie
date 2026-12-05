import type { ArmBone as LieTogetherDataArmBone } from "./ArmBone";

/**
 * The lower arm's fold when spooning, clinical degrees: the upper arm raised
 * along the floor above the head and the elbow bent back, the forearm under the
 * head as its pillow, so the arm a spooning body lies on stays behind its own
 * head instead of reaching into the partner it lies behind (the forward fold
 * met the partner's chest 42 mm deep; provisional).
 */
export const PILLOW: Readonly<Record<LieTogetherDataArmBone, readonly [number, number, number]>> = {
  upper: [160, 0, 0],
  lower: [100, 0, 0],
};
