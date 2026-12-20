import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type { IAutoMoviePose } from "@automovie/interface";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

export function indexPoseJoints(
  pose: IAutoMoviePose,
): ([number, number, number] | undefined)[] {
  const table: ([number, number, number] | undefined)[] = [];
  for (const joint of pose.joints)
    table[BONE_INDEX[joint.bone]] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return table;
}
