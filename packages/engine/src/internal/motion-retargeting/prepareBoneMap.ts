import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../../kinematics/AutoMovieEngineBoneNames";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";

/**
 * List root-reachable FK results by humanoid bone index using the same clinical
 * axes/rest frames as playback. Caller topology must describe the unchanged
 * skeleton; omission builds it for this call. Rest and pose-root scale are
 * ignored by resolvePose. An optional prepared reader belongs to the current
 * synchronous fit and shares only exact FK computation, never returned list or
 * transform ownership. An optional requested set limits outputs and computed
 * ancestry while every authored joint is still admitted in order.
 */
export function prepareBoneMap(
  skeleton: IAutoMovieSkeleton,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(
    skeleton,
  ),
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  requested?: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBones {
  const resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] =
    prepareResolvePose(
      skeleton,
      jointAxes,
      restFrames,
      topology,
      requested,
    );
  return (pose: IAutoMoviePose): IAutoMovieResolvedBones => {
    const resolved: (IAutoMovieResolvedBone | undefined)[] =
      AutoMovieEngineBoneNames.map((): undefined => undefined);
    for (const bone of resolve(pose))
      resolved[AutoMovieEngineBoneIndex[bone.bone]] = bone;
    return resolved;
  };
}
