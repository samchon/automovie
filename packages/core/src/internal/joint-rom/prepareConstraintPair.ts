import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import type { IPair } from "./IPair";
import { prepareClampJointRomValues } from "./prepareClampJointRomValues";

const prepareSwingTwistRange = AutoMovieGeometryKinematicsOperations.prepareSwingTwistRange;

/*
 * One bone's record clamp and its angle-taking form, sharing one constraint and
 * one prepared frame read once.
 */
export function prepareConstraintPair(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): IPair {
  if (constraint === null)
    return {
      joint: (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint,
      values: (
        bone: AutoMovieHumanoidBone,
        flexion: number | null,
        abduction: number | null,
        twist: number | null,
      ): IAutoMovieJointPose => ({ bone, flexion, abduction, twist }),
    };
  // Only a swing-twist gate reads the rig's frame, so an ungated constraint
  // never asks for it.
  const source: IAutoMovieJointRotationFrame | undefined =
    constraint.swingTwist === undefined || constraint.swingTwist === null
      ? undefined
      : readRig();
  const rig: IAutoMoviePreparedJointRotationFrame | undefined =
    source === undefined
      ? undefined
      : prepareSwingTwistRange(bone, source, constraint);
  const clamp: ReturnType<typeof prepareClampJointRomValues> =
    prepareClampJointRomValues(bone, constraint, rig);
  return {
    joint: (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      clamp(joint.flexion, joint.abduction, joint.twist, joint),
    values: (
      _bone: AutoMovieHumanoidBone,
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ): IAutoMovieJointPose => clamp(flexion, abduction, twist),
  };
}
