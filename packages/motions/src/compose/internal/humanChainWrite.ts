import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import type { IHumanChainPlaced } from "./IHumanChainPlaced";
import { HUMAN_CHAIN_LIMB_BONES } from "./HUMAN_CHAIN_LIMB_BONES";
import { prepareHumanChainAxesOf } from "./humanChainAxesOf";

/*
 * The posture with the chain's joints set to solved articulations, each
 * written as clinical angles read on its range. A limb whose goal moved a
 * link is kept at its fitted angles and loses its goal.
 */
export function prepareHumanChainWrite(
  body: IAutoMovieMotionHumanBody,
  chain: IHumanChainPrepared,
): (
  posture: IAutoMovieMotionHumanPosture,
  placed: IHumanChainPlaced,
  rotations: readonly IAutoMovieQuaternion[],
) => IAutoMovieMotionHumanPosture {
  const axesOf: ReturnType<typeof prepareHumanChainAxesOf> =
    prepareHumanChainAxesOf(body);
  const limbs: readonly IHeldLimb[] = chain.limbs.map(
    (limb: AutoMovieHumanLimb): IHeldLimb => ({
      without: prepareWithout(limb),
      bones: HUMAN_CHAIN_LIMB_BONES[limb].map(
        (bone: AutoMovieHumanoidBone): IHeldBone => ({
          bone,
          index: AutoMovieEngineBoneIndex[bone],
        }),
      ),
    }),
  );
  const links: readonly ILink[] = chain.bones.map(
    (bone: AutoMovieHumanoidBone): ILink => {
      const record: IAutoMovieBone =
        body.bones[AutoMovieEngineBoneIndex[bone]]!;
      return {
        bone,
        axes: axesOf(bone),
        rest: AutoMovieEngineHumanoidRestFrame[bone],
        domain: {
          bone,
          constraint: AutoMovieEngineKinematics.getConstraint(
            bone,
            record.constraint,
          ),
        },
      };
    },
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    placed: IHumanChainPlaced,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionHumanPosture => {
    const records: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of placed.pose.joints)
      records[AutoMovieEngineBoneIndex[joint.bone]] = joint;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let goals: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    for (const limb of limbs) {
      const rest: IAutoMovieMotionHumanPosture["limbs"] = limb.without(goals);
      if (rest === goals) continue;
      goals = rest;
      for (const { bone, index } of limb.bones) {
        const record: IAutoMovieJointPose | undefined = records[index];
        if (record !== undefined)
          joints[bone] = [
            record.flexion ?? 0,
            record.abduction ?? 0,
            record.twist ?? 0,
          ];
      }
    }
    links.forEach(({ bone, axes, rest, domain }: ILink, i: number): void => {
      const angles: IAutoMovieResolvedJointAngles =
        AutoMovieEngineKinematics.decomposeJointRotation(
          AutoMovieEngineQuaternion.normalize(rotations[i]!),
          axes,
          rest,
          domain,
        );
      joints[bone] = [angles.flexion, angles.abduction, angles.twist];
    });
    return { ...posture, joints, limbs: goals };
  };
}

/*
 * A link of the chain: its bone, its clinical axes, its rest frame and its
 * range.
 */
interface ILink {
  bone: AutoMovieHumanoidBone;
  axes: IAutoMovieJointAxes | undefined;
  rest: IAutoMovieRestFrame | undefined;
  domain: {
    bone: AutoMovieHumanoidBone;
    constraint: IAutoMovieJointConstraint | null;
  };
}

/*
 * A limb the chain sets: a posture's goals without its goal, the same goals
 * where it has none, and the bones kept at their fitted angles.
 */
interface IHeldLimb {
  without: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"];
  bones: readonly IHeldBone[];
}

/*
 * A bone kept at its fitted angles.
 */
interface IHeldBone {
  bone: AutoMovieHumanoidBone;
  index: number;
}

/*
 * A posture's limb goals without one limb's, the same goals where it has none.
 */
function prepareWithout(limb: AutoMovieHumanLimb): IHeldLimb["without"] {
  switch (limb) {
    case "leftArm":
      return (limbs) => {
        if (limbs.leftArm === undefined) return limbs;
        const { leftArm: _leftArm, ...rest } = limbs;
        return rest;
      };
    case "rightArm":
      return (limbs) => {
        if (limbs.rightArm === undefined) return limbs;
        const { rightArm: _rightArm, ...rest } = limbs;
        return rest;
      };
    case "leftLeg":
      return (limbs) => {
        if (limbs.leftLeg === undefined) return limbs;
        const { leftLeg: _leftLeg, ...rest } = limbs;
        return rest;
      };
    case "rightLeg":
      return (limbs) => {
        if (limbs.rightLeg === undefined) return limbs;
        const { rightLeg: _rightLeg, ...rest } = limbs;
        return rest;
      };
  }
}
