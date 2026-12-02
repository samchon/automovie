import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import type { IHumanChainPlaced } from "./IHumanChainPlaced";
import { prepareHumanChainAxesOf } from "./humanChainAxesOf";

/*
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
      axes: axesOf(bone),
      rest: AutoMovieEngineHumanoidRestFrame[bone],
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
        ({ index, axes, rest }: ILink): IAutoMovieQuaternion =>
          AutoMovieEngineKinematics.jointToQuaternion(
            records[index] ?? REST_JOINT,
            axes,
            rest,
          ),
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

/*
 * A link of the chain: its bone's index, its clinical axes and its rest frame.
 */
interface ILink {
  index: number;
  axes: IAutoMovieJointAxes | undefined;
  rest: IAutoMovieRestFrame | undefined;
}

/*
 * Whether a posture's limb goals hold a limb.
 */
function prepareHeld(
  limb: AutoMovieHumanLimb,
): (limbs: IAutoMovieMotionHumanPosture["limbs"]) => boolean {
  switch (limb) {
    case "leftArm":
      return ({ leftArm }) => leftArm !== undefined;
    case "rightArm":
      return ({ rightArm }) => rightArm !== undefined;
    case "leftLeg":
      return ({ leftLeg }) => leftLeg !== undefined;
    case "rightLeg":
      return ({ rightLeg }) => rightLeg !== undefined;
  }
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
