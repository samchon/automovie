import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  IAutoMovieClampPose,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { clampHelperPose } from "../helper-joints/clampHelperPose";
import { prepareClampJointToSkeleton } from "./prepareClampJointToSkeleton";
import { prepareJointSumLimits } from "./prepareJointSumLimits";

export function prepareClampPose(
  skeleton: IAutoMovieSkeleton,
  clamp: IAutoMovieClampPose.IJoints = prepareClampJointToSkeleton(skeleton),
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): IAutoMovieClampPose.IPrepared {
  const helpers: Map<AutoMovieSkinHelperBone, IAutoMovieHelperBone> = new Map(
    (skeleton.helpers ?? []).map(
      (helper: IAutoMovieHelperBone): [
        AutoMovieSkinHelperBone,
        IAutoMovieHelperBone,
      ] => [helper.bone, helper],
    ),
  );
  const shared: ReturnType<typeof prepareJointSumLimits> =
    prepareJointSumLimits(skeleton, restFrames);
  function clampHelper(pose: IAutoMovieHelperPose): IAutoMovieHelperPose {
    const helper: IAutoMovieHelperBone | undefined = helpers.get(pose.bone);
    return helper === undefined ? pose : clampHelperPose(helper, pose);
  }
  function project(pose: IAutoMoviePose): IAutoMoviePose {
    return {
      ...pose,
      root: pose.root,
      joints: shared.clamp(pose.joints.map(clamp)),
      ...(pose.helpers === undefined
        ? {}
        : { helpers: pose.helpers.map(clampHelper) }),
    };
  }

  // The projection carries the joint clamp it maps and that clamp's
  // angle-taking form as its own members: a borrower that holds the
  // projection reads them, nothing is looked up.
  return Object.assign(project, { joints: clamp, values: clamp.values });
}
