import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanBody,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import { HUMAN_CHAIN_LIMB_BONES } from "./HUMAN_CHAIN_LIMB_BONES";
import { humanChainAxesOf } from "./humanChainAxesOf";
import { humanChainFrameOf } from "./humanChainFrameOf";

/*
 * Read a chain's links from the rig: rest placements, merged axes and
 * rest-relative ranges.
 */
export function prepareHumanChain(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): IHumanChainPrepared {
  const links: IAutoMovieMotionChain.ILink[] = bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionChain.ILink => {
      const record: IAutoMovieBone =
        body.bones[AutoMovieEngineBoneIndex[bone]]!;
      const axes: IAutoMovieJointAxes | undefined = humanChainAxesOf(
        body,
        bone,
      );
      return {
        link: bone,
        rest: {
          position: record.rest.translation,
          rotation: record.rest.rotation,
        },
        ...(axes === undefined ? {} : { axes }),
        limit: limitOf(bone, record),
      };
    },
  );
  const parent: AutoMovieHumanoidBone | null =
    body.bones[AutoMovieEngineBoneIndex[bones[0]!]]?.parent ?? null;
  return {
    bones,
    links,
    parent,
    limbs: LIMBS.filter((limb: AutoMovieHumanLimb): boolean =>
      bones.some((bone: AutoMovieHumanoidBone): boolean =>
        descends(body, bone, HUMAN_CHAIN_LIMB_BONES[limb][0]),
      ),
    ),
    requested: [...bones, ...(parent === null ? [] : [parent])].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  };
}

/*
 * The limbs a goal moves, in a fixed order.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];

/*
 * Whether `bone` is `ancestor` or lies below it.
 */
function descends(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  ancestor: AutoMovieHumanoidBone,
): boolean {
  let at: AutoMovieHumanoidBone | null = bone;
  while (at !== null) {
    if (at === ancestor) return true;
    at = body.bones[AutoMovieEngineBoneIndex[at]]?.parent ?? null;
  }
  return false;
}

/*
 * A bone's range as a chain link's limit: the clinical range made
 * rest-relative by its rest frame, or free for a joint with no range.
 */
function limitOf(
  bone: AutoMovieHumanoidBone,
  record: IAutoMovieBone,
): IAutoMovieMotionChain.ILink["limit"] {
  const clinical: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(bone, record.constraint);
  if (clinical === null) return { type: "free" };
  const frame: IAutoMovieRestFrame | undefined = humanChainFrameOf(bone);
  return {
    type: "clinical",
    constraint:
      frame === undefined
        ? clinical
        : AutoMovieEngineKinematics.restRelativeConstraint(clinical, frame),
  };
}
