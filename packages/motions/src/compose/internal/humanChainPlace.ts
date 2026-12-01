import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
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

import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import type { IHumanChainPlaced } from "./IHumanChainPlaced";
import { humanChainAxesOf } from "./humanChainAxesOf";
import { humanChainFrameOf } from "./humanChainFrameOf";

/*
 * A chain's articulations and parent frame on a posture.
 */
export function humanChainPlace(
  body: IAutoMovieMotionHumanBody,
  chain: IHumanChainPrepared,
  posture: IAutoMovieMotionHumanPosture,
): IHumanChainPlaced {
  const fitted: boolean = chain.limbs.some(
    (limb: AutoMovieHumanLimb): boolean => posture.limbs[limb] !== undefined,
  );
  const pose: IAutoMoviePose = fitted
    ? resolveHumanPosture(
        body,
        posture,
        undefined,
        {},
        chain.requested,
      ).pose
    : authoredHumanTrunkPose(body, posture, posture.joints);
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    pose,
    chain.requested,
  );
  const records: (IAutoMovieJointPose | undefined)[] = new Map(
    pose.joints.map(
      (
        joint: IAutoMovieJointPose,
      ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [joint.bone, joint],
    ),
  );
  const root: IAutoMovieResolvedBone | undefined =
    chain.parent === null ? undefined : bones[AutoMovieEngineBoneIndex[chain.parent]];
  return {
    base: chain.bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
        AutoMovieEngineKinematics.jointToQuaternion(
          records[AutoMovieEngineBoneIndex[bone]] ?? REST_JOINT,
          humanChainAxesOf(body, bone),
          humanChainFrameOf(bone),
        ),
    ),
    parent:
      root === undefined
        ? {
            position: pose.root?.translation ?? { x: 0, y: 0, z: 0 },
            rotation: pose.root?.rotation ?? IDENTITY,
          }
        : { position: root.worldPosition, rotation: root.worldRotation },
    frames: chain.bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform => {
        const read: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[bone]]!;
        return { position: read.worldPosition, rotation: read.worldRotation };
      },
    ),
    pose,
  };
}

/*
 * A joint at clinical zero.
 */
const REST_JOINT: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist"> =
  { flexion: 0, abduction: 0, twist: 0 };

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
