import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";

/**
 * Bind canonical world-space forward kinematics to a bone demand.
 *
 * The requested names are snapshotted with their ancestor closure. Each call
 * returns fresh frames for the reachable requested bones. Omit the demand to
 * read every reachable bone in parent-first order.
 */
export function preparePoseBones(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): IHumanPoseBones {
  if (requested === undefined)
    return (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
      body.poseResolution.resolveMap(pose);
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(requested);
  return (
    pose: IAutoMoviePose,
  ): IAutoMovieResolvedBones =>
    demand.map(pose);
}
