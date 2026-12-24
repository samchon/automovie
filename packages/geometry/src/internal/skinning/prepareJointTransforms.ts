import type {
  IAutoMovieHelperBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkinRollHelper,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHelperLocal } from "../helper-joints/IHelperLocal";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { BONE_NAMES } from "../skeleton-bones/BONE_NAMES";
import { BONE_PARENT } from "../skeleton-bones/BONE_PARENT";
import type { IBoundJoint } from "./IBoundJoint";
import type { IJointTransform } from "./IJointTransform";
import { resolveSkinRollHelperRotation } from "./resolveSkinRollHelperRotation";
import { takeSkinSide } from "./takeSkinSide";
import { writeJointStretch } from "./writeJointStretch";

/**
 * Prepare a skin joint-transform evaluator over bones of any names, VRM-style
 * roll-constrained twist helpers and the skeleton's posed helpers, writing into a
 * reused scratch array so warm pose updates allocate nothing per joint.
 *
 * A joint names a bone of `rest`, whose place there is its number here.
 *
 * A skeleton helper rides its parent, a humanoid bone or an earlier helper, by
 * the local frame the caller resolved from the pose (`prepareHelperLocals`),
 * one per helper in `helpers` order; omitted, every helper rests.
 *
 * A helper's local scale scales the skin it carries about its origin along
 * its posed axes: in bind space, along its rest axes about its rest origin
 * before its rigid transform, the non-rigid part Kavan et al. 2008
 * ("Geometric skinning with approximate dual quaternion blending", section
 * 4.1) separate from the blended rigid part. Its children ride the unscaled
 * frame.
 *
 * A quaternion and its negative are the same rotation, but a blend goes the
 * short or the long way round by their signs. Algorithm 1 of that paper picks
 * the sign at each vertex by one of its influences, so a joint past a half turn
 * changes side between two vertices and tears the skin. Here each joint takes
 * the side of the one it hangs on, once for the pose.
 */
export function prepareJointTransforms(
  joints: readonly string[],
  rest: readonly IAutoMovieResolvedBone[],
  rollHelpers?: readonly IAutoMovieSkinRollHelper[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  helperLocals?: readonly IHelperLocal[],
) => readonly IJointTransform[] {
  const numbers: Map<string, number> = new Map(
    rest.map(({ bone }, index): [string, number] => [bone, index]),
  );
  const numberOf = (name: string): number => numbers.get(name) ?? -1;
  const above: readonly number[] = rest.map((bone): number => {
    if (bone.parent !== undefined)
      return bone.parent === null ? -1 : numberOf(bone.parent);
    let named: number = BONE_PARENT[BONE_INDEX[bone.bone] ?? 0]!;
    while (named >= 0 && numberOf(BONE_NAMES[named]!) < 0) named = BONE_PARENT[named]!;
    return named < 0 ? -1 : numberOf(BONE_NAMES[named]!);
  });
  const rollByName: Map<string, IAutoMovieSkinRollHelper> = new Map(
    (rollHelpers ?? []).map(
      (helper: IAutoMovieSkinRollHelper): [string, IAutoMovieSkinRollHelper] => [
        helper.name,
        helper,
      ],
    ),
  );
  const chain: IHelperLink[] = prepareHelperChain(helpers ?? [], rest, numberOf);
  const chainByName: Map<string, number> = new Map(
    chain.map((link: IHelperLink, index: number): [
      string,
      number,
    ] => [link.helper.bone, index]),
  );
  const bound: IBoundJoint[] = joints.map(
    (joint: string): IBoundJoint => {
      const link: number | undefined = chainByName.get(joint);
      if (link !== undefined)
        return {
          joint,
          bone: -1,
          parentBone: -1,
          sourceBone: -1,
          helper: null,
          link,
          sourceRestLocal: null,
          rest: {
            position: chain[link]!.restPosition,
            inverse: chain[link]!.restInverse,
          },
        };
      const helper: IAutoMovieSkinRollHelper | undefined = rollByName.get(joint);
      if (helper !== undefined) {
        const parentBone: number = numberOf(helper.parent);
        const sourceBone: number = numberOf(helper.source);
        const parentRest: IAutoMovieResolvedBone | undefined =
          rest[parentBone];
        const sourceRest: IAutoMovieResolvedBone | undefined =
          rest[sourceBone];
        if (parentRest === undefined || sourceRest === undefined)
          return {
            joint,
            bone: -1,
            parentBone,
            sourceBone,
            helper,
            link: -1,
            sourceRestLocal: null,
            rest: null,
          };
        return {
          joint,
          bone: -1,
          parentBone,
          sourceBone,
          helper,
          link: -1,
          sourceRestLocal: sourceRest.localRotation,
          rest: {
            position: ride(parentRest, helper.rest.translation),
            inverse: inverse(
              multiply(parentRest.worldRotation, helper.rest.rotation),
            ),
          },
        };
      }
      const bone: number = numberOf(joint);
      const r: IAutoMovieResolvedBone | undefined = rest[bone];
      return {
        joint,
        bone,
        parentBone: -1,
        sourceBone: -1,
        helper: null,
        link: -1,
        sourceRestLocal: null,
        rest:
          r === undefined
            ? null
            : {
                position: r.worldPosition,
                inverse: inverse(r.worldRotation),
              },
      };
    },
  );
  // The bones the joints hang on, parents first, as they are resolved.
  const carrying: Set<number> = new Set();
  for (const at of [
    ...bound.flatMap((entry: IBoundJoint): number[] => [entry.bone, entry.parentBone]),
    ...chain.map((link: IHelperLink): number => link.parentBone),
  ])
    for (let bone: number = at; bone >= 0; bone = above[bone]!) carrying.add(bone);
  const carriers: ICarrier[] = [...carrying]
    .sort((a: number, b: number): number => a - b)
    .map((bone: number): ICarrier => ({
      bone,
      inverse: inverse(rest[bone]!.worldRotation),
    }));
  const turns: (IAutoMovieQuaternion | undefined)[] = [];
  const posedBones: (IAutoMovieResolvedBone | undefined)[] = [];
  const output: IJointTransform[] = bound.map(
    (): IJointTransform => ({
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      translation: { x: 0, y: 0, z: 0 },
      dual: { x: 0, y: 0, z: 0, w: 0 },
      scaled: false,
      stretch: new Float64Array(9),
      offset: { x: 0, y: 0, z: 0 },
    }),
  );
  return (
    posed: readonly IAutoMovieResolvedBone[],
    helperLocals?: readonly IHelperLocal[],
  ): readonly IJointTransform[] => {
    posedBones.length = 0;
    for (const bone of posed) {
      const number: number = numberOf(bone.bone);
      if (number >= 0) posedBones[number] = bone;
    }
    turns.length = 0;
    for (const { bone, inverse: back } of carriers) {
      const at: IAutoMovieResolvedBone | undefined = posedBones[bone];
      if (at === undefined) continue;
      let carrier: number = above[bone]!;
      while (carrier >= 0 && turns[carrier] === undefined)
        carrier = above[carrier]!;
      turns[bone] = takeSkinSide(
        multiply(at.worldRotation, back),
        turns[carrier],
      );
    }
    // Each helper's posed frame, parents first, once per call.
    for (let i: number = 0; i < chain.length; ++i) {
      const link: IHelperLink = chain[i]!;
      const parent: IFrame | undefined =
        link.parentLink >= 0
          ? chain[link.parentLink]!.posed
          : posedBones[link.parentBone];
      if (parent === undefined)
        throw new Error(
          `skin helper "${link.helper.bone}" rides "${link.helper.parent}", which the posed bones lack`,
        );
      const local: IHelperLocal = helperLocals?.[i] ?? link.helper.rest;
      link.posed.worldPosition = ride(parent, local.translation);
      link.posed.worldRotation = multiply(parent.worldRotation, local.rotation);
      link.turn = takeSkinSide(
        multiply(link.posed.worldRotation, link.restInverse),
        link.parentLink >= 0
          ? chain[link.parentLink]!.turn
          : turns[link.parentBone],
      );
    }
    for (let i: number = 0; i < bound.length; ++i) {
      const entry: IBoundJoint = bound[i]!;
      let worldPosition: IAutoMovieVector3;
      let rotation: IAutoMovieQuaternion;
      if (entry.link >= 0) {
        worldPosition = chain[entry.link]!.posed.worldPosition;
        rotation = chain[entry.link]!.turn;
      } else if (entry.helper !== null) {
        const parentPosed: IAutoMovieResolvedBone | undefined =
          posedBones[entry.parentBone];
        const sourcePosed: IAutoMovieResolvedBone | undefined =
          posedBones[entry.sourceBone];
        if (
          entry.rest === null ||
          entry.sourceRestLocal === null ||
          parentPosed === undefined ||
          sourcePosed === undefined
        )
          throw new Error(
            `skin roll helper "${entry.joint}" is missing its parent or source bone from the ${entry.rest === null ? "rest" : "posed"} bones`,
          );
        const helperLocal: IAutoMovieQuaternion = resolveSkinRollHelperRotation(
          entry.sourceRestLocal,
          sourcePosed.localRotation,
          entry.helper,
        );
        worldPosition = ride(parentPosed, entry.helper.rest.translation);
        rotation = takeSkinSide(
          multiply(
            multiply(parentPosed.worldRotation, helperLocal),
            entry.rest.inverse,
          ),
          turns[entry.parentBone],
        );
      } else {
        const p: IAutoMovieResolvedBone | undefined =
          entry.bone >= 0 ? posedBones[entry.bone] : undefined;
        if (entry.rest === null || p === undefined)
          throw new Error(
            `skin joint "${entry.joint}" is missing from the ${entry.rest === null ? "rest" : "posed"} bones`,
          );
        worldPosition = p.worldPosition;
        rotation = turns[entry.bone]!;
      }
      const turned: IAutoMovieVector3 = rotateVector(
        rotation,
        entry.rest!.position,
      );
      const tx: number = worldPosition.x - turned.x;
      const ty: number = worldPosition.y - turned.y;
      const tz: number = worldPosition.z - turned.z;
      const rx: number = rotation.x;
      const ry: number = rotation.y;
      const rz: number = rotation.z;
      const rw: number = rotation.w;
      const slot: IJointTransform = output[i]!;
      slot.rotation.x = rx;
      slot.rotation.y = ry;
      slot.rotation.z = rz;
      slot.rotation.w = rw;
      slot.translation.x = tx;
      slot.translation.y = ty;
      slot.translation.z = tz;
      // dual = 0.5 * (t, 0) * r
      slot.dual.x = 0.5 * (tx * rw + ty * rz - tz * ry);
      slot.dual.y = 0.5 * (ty * rw + tz * rx - tx * rz);
      slot.dual.z = 0.5 * (tz * rw + tx * ry - ty * rx);
      slot.dual.w = 0.5 * (-tx * rx - ty * ry - tz * rz);
      const scale: IAutoMovieVector3 | undefined =
        entry.link >= 0 ? helperLocals?.[entry.link]?.scale : undefined;
      slot.scaled =
        scale !== undefined &&
        (scale.x !== 1 || scale.y !== 1 || scale.z !== 1);
      if (slot.scaled)
        writeJointStretch(
          slot,
          chain[entry.link]!.restRotation,
          chain[entry.link]!.restPosition,
          scale!,
        );
    }
    return output;
  };
}

interface IFrame {
  worldPosition: IAutoMovieVector3;
  worldRotation: IAutoMovieQuaternion;
}

/** A bone some joint hangs on, with the inverse of its rotation at rest. */
interface ICarrier {
  bone: number;
  inverse: IAutoMovieQuaternion;
}

interface IHelperLink {
  helper: IAutoMovieHelperBone;
  /** The parent's number among the bones, or -1 when it is a helper. */
  parentBone: number;
  /** The parent's place in the chain, or -1 when it is a bone. */
  parentLink: number;
  restPosition: IAutoMovieVector3;
  restRotation: IAutoMovieQuaternion;
  restInverse: IAutoMovieQuaternion;
  posed: IFrame;
  /** The rotation from rest to pose, on the side of the parent's. */
  turn: IAutoMovieQuaternion;
}

function prepareHelperChain(
  helpers: readonly IAutoMovieHelperBone[],
  rest: readonly IAutoMovieResolvedBone[],
  numberOf: (name: string) => number,
): IHelperLink[] {
  const chain: IHelperLink[] = [];
  for (const helper of helpers) {
    const parentLink: number = chain.findIndex(
      (link: IHelperLink): boolean => link.helper.bone === helper.parent,
    );
    const parentBone: number =
      parentLink >= 0 ? -1 : numberOf(helper.parent);
    const parent: IFrame | undefined =
      parentLink >= 0
        ? {
            worldPosition: chain[parentLink]!.restPosition,
            worldRotation: chain[parentLink]!.restRotation,
          }
        : rest[parentBone];
    if (parent === undefined)
      throw new Error(
        `skin helper "${helper.bone}" rides "${helper.parent}", which neither the rest bones nor an earlier helper resolve`,
      );
    const restPosition: IAutoMovieVector3 = ride(
      parent,
      helper.rest.translation,
    );
    const restRotation: IAutoMovieQuaternion = multiply(
      parent.worldRotation,
      helper.rest.rotation,
    );
    chain.push({
      helper,
      parentBone,
      parentLink,
      restPosition,
      restRotation,
      restInverse: inverse(restRotation),
      posed: { worldPosition: restPosition, worldRotation: restRotation },
      turn: { x: 0, y: 0, z: 0, w: 1 },
    });
  }
  return chain;
}

function ride(
  parent: IFrame,
  translation: IAutoMovieVector3,
): IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = rotateVector(
    parent.worldRotation,
    translation,
  );
  return {
    x: parent.worldPosition.x + offset.x,
    y: parent.worldPosition.y + offset.y,
    z: parent.worldPosition.z + offset.z,
  };
}
