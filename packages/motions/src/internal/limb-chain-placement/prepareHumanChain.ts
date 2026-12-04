import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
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

import { HUMAN_CHAIN_LIMB_BONES } from "../../internal/limb-chain-placement/HUMAN_CHAIN_LIMB_BONES";
import type { IHumanChainPrepared } from "./IHumanChainPrepared";
import { prepareHumanChainAxesOf } from "./prepareHumanChainAxesOf";

/*
 * Read a chain's links from the rig: rest placements, merged axes and
 * rest-relative ranges.
 */
export function prepareHumanChain(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): IHumanChainPrepared {
  const axesOf: ReturnType<typeof prepareHumanChainAxesOf> =
    prepareHumanChainAxesOf(body);
  const links: IAutoMovieMotionChain.ILink[] = bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionChain.ILink => {
      const record: IAutoMovieBone =
        body.bones[AutoMovieEngineBoneIndex[bone]]!;
      const axes: IAutoMovieJointAxes | undefined = axesOf(bone);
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
  const under: (ancestor: AutoMovieHumanoidBone) => boolean = prepareUnder(
    body,
    bones,
  );
  function moves(
    limb: AutoMovieHumanLimb,
    root: AutoMovieHumanoidBone,
  ): readonly AutoMovieHumanLimb[] {
    return under(root) ? [limb] : [];
  }
  return {
    bones,
    links,
    parent,
    // The limbs a goal moves, in a fixed order.
    limbs: [
      ...moves("leftArm", HUMAN_CHAIN_LIMB_BONES.leftArm[0]!),
      ...moves("rightArm", HUMAN_CHAIN_LIMB_BONES.rightArm[0]!),
      ...moves("leftLeg", HUMAN_CHAIN_LIMB_BONES.leftLeg[0]!),
      ...moves("rightLeg", HUMAN_CHAIN_LIMB_BONES.rightLeg[0]!),
    ],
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
 * Prepare whether a chain holds a bone or lies below it: some bone of the chain
 * has it on its way up to the rig's root.
 */
function prepareUnder(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): (ancestor: AutoMovieHumanoidBone) => boolean {
  const ways: readonly AutoMovieHumanoidBone[] = bones.flatMap(
    (bone: AutoMovieHumanoidBone): readonly AutoMovieHumanoidBone[] => {
      const way: AutoMovieHumanoidBone[] = [];
      let at: AutoMovieHumanoidBone | null = bone;
      while (at !== null) {
        way.push(at);
        at = body.bones[AutoMovieEngineBoneIndex[at]]?.parent ?? null;
      }
      return way;
    },
  );
  return (ancestor: AutoMovieHumanoidBone): boolean =>
    ways.includes(ancestor);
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
  const frame: IAutoMovieRestFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[bone];
  return {
    type: "clinical",
    constraint:
      frame === undefined
        ? clinical
        : AutoMovieEngineKinematics.restRelativeConstraint(clinical, frame),
  };
}
