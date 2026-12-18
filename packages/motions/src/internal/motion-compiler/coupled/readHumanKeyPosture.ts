import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieBone,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseJointCodec,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { humanRig } from "../../body-kinematics/humanRig";

/**
 * Read the joint angles and the root that place a key pose's resolved bones.
 *
 * Each joint is its local rotation without the rest, read in the body's own
 * axes and range by Core's codec.
 *
 * @param key The reference body and its resolved bones, the hips among them.
 * @returns The posture. A bone the key leaves out is left out.
 */
export function readHumanKeyPosture({
  body,
  bones,
}: IAutoMovieMotionHumanMeeting.IMeshKey): IAutoMovieMotionHumanPosture {
  const codec: IAutoMoviePoseJointCodec.ICodec =
    AutoMovieCoreKinematics.preparePoseJointCodec(humanRig(body));
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, rest } of body.skeleton.bones) {
    const index: number = AutoMovieCoreBoneIndex[bone];
    const resolved: IAutoMovieResolvedBone | undefined = bones[index];
    if (resolved === undefined) continue;
    joints[bone] = codec.angles(
      index,
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(rest.rotation),
        resolved.localRotation,
      ),
    );
  }
  const hips: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.hips]!;
  const { rest }: IAutoMovieBone = body.bones[AutoMovieCoreBoneIndex.hips]!;
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    hips.worldRotation,
    AutoMovieCoreQuaternion.inverse(hips.localRotation),
  );
  return {
    root: AutoMovieCoreVector3.subtract(
      hips.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(rotation, rest.translation),
    ),
    ...humanPostureHeadingAngles(rotation),
    joints,
    limbs: {},
  };
}
