import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { preparePoseResolution } from "../kinematics/forward-kinematics/preparePoseResolution";

export function prepareResolvePoseMap(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(skeleton),
  requested?: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBones {
  return preparePoseResolution(
    skeleton,
    jointAxes,
    restFrames,
    topology,
    requested,
    true,
  );
}
