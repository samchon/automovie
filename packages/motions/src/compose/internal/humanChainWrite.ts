import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import type { IHumanChainPlaced } from "./IHumanChainPlaced";
import { HUMAN_CHAIN_LIMB_BONES } from "./HUMAN_CHAIN_LIMB_BONES";
import { humanChainAxesOf } from "./humanChainAxesOf";
import { humanChainFrameOf } from "./humanChainFrameOf";

/*
 * The posture with the chain's joints set to solved articulations, each
 * written as clinical angles read on its range. A limb whose goal moved a
 * link is kept at its fitted angles and loses its goal.
 */
export function humanChainWrite(
  body: IAutoMovieMotionHumanBody,
  chain: IHumanChainPrepared,
  posture: IAutoMovieMotionHumanPosture,
  placed: IHumanChainPlaced,
  rotations: readonly IAutoMovieQuaternion[],
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  let limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
  for (const limb of chain.limbs) {
    if (posture.limbs[limb] === undefined) continue;
    if (limbs === posture.limbs) limbs = { ...posture.limbs };
    delete limbs[limb];
    for (const bone of HUMAN_CHAIN_LIMB_BONES[limb]) {
      const record: IAutoMovieJointPose | undefined = placed.pose.joints.find(
        (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
      );
      if (record !== undefined)
        joints[bone] = [
          record.flexion ?? 0,
          record.abduction ?? 0,
          record.twist ?? 0,
        ];
    }
  }
  chain.bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
    const record: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex[bone]]!;
    const angles: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematics.decomposeJointRotation(
        AutoMovieEngineQuaternion.normalize(rotations[i]!),
        humanChainAxesOf(body, bone),
        humanChainFrameOf(bone),
        {
          bone,
          constraint: AutoMovieEngineKinematics.getConstraint(
            bone,
            record.constraint,
          ),
        },
      );
    joints[bone] = [angles.flexion, angles.abduction, angles.twist];
  });
  return { ...posture, joints, limbs };
}
