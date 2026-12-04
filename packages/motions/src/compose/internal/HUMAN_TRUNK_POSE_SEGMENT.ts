import type { HumanTrunkPoseSpinalBone } from "../../internal/trunk-pose/HumanTrunkPoseSpinalBone";
import type { IHumanTrunkPoseSpinal } from "../../internal/trunk-pose/IHumanTrunkPoseSpinal";

/*
 * Each spinal joint's segment in the weights.
 */
export const HUMAN_TRUNK_POSE_SEGMENT: Readonly<Record<HumanTrunkPoseSpinalBone, keyof IHumanTrunkPoseSpinal>> = {
  spine: "lumbar",
  chest: "thoracic",
  neck: "cervical",
};
