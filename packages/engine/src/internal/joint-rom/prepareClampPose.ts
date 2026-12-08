import type {
  IAutoMovieClampPose,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { prepareClampJointToSkeleton } from "./prepareClampJointToSkeleton";

export function prepareClampPose(
  skeleton: IAutoMovieSkeleton,
): IAutoMovieClampPose.IPrepared {
  const clamp: IAutoMovieClampPose.IJoints =
    prepareClampJointToSkeleton(skeleton);
  function project(pose: IAutoMoviePose): IAutoMoviePose {
    return {
      skeleton: pose.skeleton,
      root: pose.root,
      joints: pose.joints.map(clamp),
    };
  }

  // The projection carries the joint clamp it maps and that clamp's
  // angle-taking form as its own members: a borrower that holds the
  // projection reads them, nothing is looked up.
  return Object.assign(project, { joints: clamp, values: clamp.values });
}
