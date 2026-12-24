import type {
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { preparePoseResolution } from "../kinematics/forward-kinematics/preparePoseResolution";

export function prepareResolvePose(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<string, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<string, IAutoMovieRestFrame>>,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(skeleton),
  requested?: readonly string[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
  return preparePoseResolution(
    skeleton,
    jointAxes,
    restFrames,
    topology,
    requested,
    false,
  );
}
