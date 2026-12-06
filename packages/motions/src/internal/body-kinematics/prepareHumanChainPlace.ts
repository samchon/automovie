import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import type { IHumanChainPlaced } from "../limb-chain-placement/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../limb-chain-placement/IHumanChainPrepared";
import { prepareHumanChainAxesOf } from "../limb-chain-placement/prepareHumanChainAxesOf";
import { prepareHeld } from "./prepare-human-chain-place/prepareHeld";
import type { ILink } from "./prepare-human-chain-place/ILink";
import { REST_JOINT } from "./prepare-human-chain-place/REST_JOINT";
import { IDENTITY } from "../reference-frames/IDENTITY";

/**
 * A chain's articulations and parent frame on a posture.
 */
export function prepareHumanChainPlace(
  body: IAutoMovieMotionHumanBody,
  chain: IHumanChainPrepared,
): (posture: IAutoMovieMotionHumanPosture) => IHumanChainPlaced {
  const held: readonly ((
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => boolean)[] = chain.limbs.map(prepareHeld);
  const posed: IHumanPoseBones = preparePoseBones(body, chain.requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, chain.requested);
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  const axesOf: ReturnType<typeof prepareHumanChainAxesOf> =
    prepareHumanChainAxesOf(body);
  const links: readonly ILink[] = chain.bones.map(
    (bone: AutoMovieHumanoidBone): ILink => ({
      index: AutoMovieEngineBoneIndex[bone],
      compose: AutoMovieEngineKinematics.prepareJointToQuaternion(
        axesOf(bone),
        AutoMovieEngineHumanoidRestFrame[bone],
      ),
    }),
  );
  const parent: number | undefined =
    chain.parent === null ? undefined : AutoMovieEngineBoneIndex[chain.parent];
  return (posture: IAutoMovieMotionHumanPosture): IHumanChainPlaced => {
    const fitted: boolean = held.some((of): boolean => of(posture.limbs));
    const pose: IAutoMoviePose = fitted
      ? resolve(posture).pose
      : authored(posture, posture.joints);
    const bones: IAutoMovieResolvedBones = posed(pose);
    const records: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of pose.joints)
      records[AutoMovieEngineBoneIndex[joint.bone]] = joint;
    const root: IAutoMovieResolvedBone | undefined =
      parent === undefined ? undefined : bones[parent];
    return {
      base: links.map(
        ({ index, compose }: ILink): IAutoMovieQuaternion =>
          compose(records[index] ?? REST_JOINT),
      ),
      parent:
        root === undefined
          ? {
              position: pose.root?.translation ?? { x: 0, y: 0, z: 0 },
              rotation: pose.root?.rotation ?? IDENTITY,
            }
          : { position: root.worldPosition, rotation: root.worldRotation },
      frames: links.map(({ index }: ILink): IAutoMovieRigidTransform => {
        const read: IAutoMovieResolvedBone = bones[index]!;
        return { position: read.worldPosition, rotation: read.worldRotation };
      }),
      pose,
    };
  };
}
