import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPoseJointIndex } from "./IPoseJointIndex";

/** Index a pose's last record of each bone by the bone's index. */
export function prepareJointIndex(pose: IAutoMoviePose): IPoseJointIndex {
  const joints: readonly IAutoMovieJointPose[] = pose.joints;
  // Each pose's last record of a bone, by the bone's index.
  const byBone: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of joints) byBone[BONE_INDEX[joint.bone]] = joint;
  return { pose, joints, byBone };
}
