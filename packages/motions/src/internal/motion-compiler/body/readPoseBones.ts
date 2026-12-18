import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/**
 * Bind the body's own forward-kinematics resolver for the requested bones.
 *
 * The body owns its pose resolution; the compiler reads it through the same
 * resolver a performance evaluator uses.
 *
 * @param body The performer's body.
 * @param requested Bones to resolve with their ancestor closure; all when absent.
 * @returns The reader of resolved world-space bones from a pose.
 */
export function readPoseBones(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBones {
  if (requested === undefined)
    return (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
      body.poseResolution.resolveMap(pose);
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(requested);
  return (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
    demand.map(pose);
}
