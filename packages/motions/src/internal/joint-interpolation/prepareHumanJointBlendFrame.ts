import {
  AutoMovieCoreDefaultJointAxes,
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreSwingTwistRange,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../body-kinematics/readHumanBone";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/** Resolve the clinical chart basis and rest rotation once. */
export function prepareHumanJointBlendFrame(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
): IHumanJointBlendFrame | null {
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieCoreKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  if (
    constraint !== null &&
    (constraint.flexion === null ||
      constraint.abduction === null ||
      constraint.twist === null)
  )
    return null;

  // The last record that declares axes states them; earlier ones stand where
  // it declares none.
  const axes: IAutoMovieJointAxes | undefined =
    [...body.skeleton.bones].reverse().find(
      (row: IAutoMovieBone): boolean =>
        row.bone === bone && row.axes !== undefined,
    )?.axes ?? AutoMovieCoreHumanoidJointAxes[bone];
  const swing: IAutoMovieJointConstraint["swingTwist"] = constraint?.swingTwist;
  const frame: IAutoMovieJointRotationFrame | undefined =
    swing === undefined || swing === null
      ? undefined
      : AutoMovieCoreSwingTwistRange.fromAxes(bone, axes);
  return {
    basis: AutoMovieCoreKinematics.normalizeJointAxes(
      axes ?? AutoMovieCoreDefaultJointAxes,
      "jointToQuaternion axes",
    ),
    rest: AutoMovieCoreHumanoidRestFrame[bone],
    domain: {
      bone,
      constraint:
        constraint === null || swing === null
          ? constraint
          : { ...constraint, swingTwist: null },
    },
    constraint,
    range:
      frame === undefined || constraint === null
        ? undefined
        : AutoMovieCoreSwingTwistRange.prepare(bone, frame, constraint),
  };
}
