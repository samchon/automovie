import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { ZERO } from "../reference-frames/ZERO";
import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";

/**
 * Seed each relative support in dependency order before fitting the body.
 *
 * The effector keeps the authored twist and bend side. A normal requests the
 * shortest rotation to oppose the support. The two-bone solve (ozz-animation
 * 744eb9d9, IKTwoBoneJob) then places the wrist or ankle. The complete fit
 * still checks the actual relative contacts, balance, limits and clearances.
 *
 * @param body The skeleton owning the ordered limb chains.
 * @param resolve The action's posture resolver.
 * @param frames The action's resolved bone reader.
 * @returns The preferred posture with the requested limb chains placed.
 */
export function prepareHumanKeyedSelfSupportSeed(
  body: IAutoMovieMotionHumanBody,
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  frames: ReturnType<typeof preparePoseBones>,
): (
  seed: IAutoMovieMotionHumanPosture,
  contacts: readonly IHumanKeyedSelfSupport[],
) => IAutoMovieMotionHumanPosture {
  return (
    seed: IAutoMovieMotionHumanPosture,
    contacts: readonly IHumanKeyedSelfSupport[],
  ): IAutoMovieMotionHumanPosture => {
    if (contacts.length === 0) return seed;
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...seed.joints };
    const posture: IAutoMovieMotionHumanPosture = { ...seed, joints };
    let pose: IAutoMoviePose = resolve(seed).pose;
    for (const { limb, on, target } of contacts) {
      const bones: IAutoMovieResolvedBones = frames(pose);
      const anchor: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[on]]!;
      const current: IAutoMovieQuaternion = bones[AutoMovieCoreBoneIndex[target.bone]]!.worldRotation;
      const rotation: IAutoMovieQuaternion = target.normal === undefined
        ? current
        : AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreMath.rotationBetween(
              AutoMovieCoreQuaternion.rotateVector(
                current,
                target.normal.local,
              ),
              AutoMovieCoreQuaternion.rotateVector(
                anchor.worldRotation,
                target.normal.world,
              ),
            ),
            current,
          );
      const goal: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        anchor.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(anchor.worldRotation, target.goal),
      );
      const { chain } = body.chains[limb]!;
      pose = resolve({
        ...posture,
        limbs: {
          [limb]: {
            point: AutoMovieCoreVector3.subtract(
              goal, AutoMovieCoreQuaternion.rotateVector(rotation, target.point ?? ZERO),
            ),
            bend: bones[AutoMovieCoreBoneIndex[chain.lower]]!.worldPosition,
            ...(target.point === undefined || target.point === ZERO ? {} : { rotation }),
          },
        },
      }).pose;
      for (const joint of pose.joints)
        if (
          joint.bone === chain.upper ||
          joint.bone === chain.lower ||
          joint.bone === chain.effector
        )
          joints[joint.bone] =
            [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    }
    return posture;
  };
}
