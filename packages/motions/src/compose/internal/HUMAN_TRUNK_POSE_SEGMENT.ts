import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import type { HumanTrunkPoseSpinalBone } from "./HumanTrunkPoseSpinalBone";

/*
 * Each spinal joint's segment in the weights.
 */
export const HUMAN_TRUNK_POSE_SEGMENT: Readonly<Record<HumanTrunkPoseSpinalBone, keyof IHumanTrunkPoseSpinal>> = {
  spine: "lumbar",
  chest: "thoracic",
  neck: "cervical",
};
