import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import type { IPoseJointIndex } from "./IPoseJointIndex";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/** Index a pose's last record of each bone by the bone's index. */
export function prepareJointIndex(pose: IAutoMoviePose): IPoseJointIndex {
  const joints: readonly IAutoMovieJointPose[] = pose.joints;
  // Each pose's last record of a bone, by the bone's index.
  const byBone: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of joints) byBone[BONE_INDEX[joint.bone]] = joint;
  return { pose, joints, byBone };
}
