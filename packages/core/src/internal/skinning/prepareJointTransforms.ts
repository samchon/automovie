import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkinRollHelper,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import type { IBoundJoint } from "./IBoundJoint";
import type { IJointTransform } from "./IJointTransform";
import { resolveSkinRollHelperRotation } from "./resolveSkinRollHelperRotation";

/**
 * Prepare a skin joint-transform evaluator supporting canonical humanoid bones
 * and VRM-style roll-constrained twist helpers, writing into a reused scratch
 * array so warm pose updates allocate nothing per joint.
 */
export function prepareJointTransforms(
  joints: readonly AutoMovieSkinJoint[],
  rest: readonly IAutoMovieResolvedBone[],
  rollHelpers?: readonly IAutoMovieSkinRollHelper[],
): (posed: readonly IAutoMovieResolvedBone[]) => readonly IJointTransform[] {
  const restBones: IAutoMovieResolvedBones = indexResolvedBones(rest);
  const helpersByName: Map<string, IAutoMovieSkinRollHelper> = new Map(
    (rollHelpers ?? []).map(
      (helper: IAutoMovieSkinRollHelper): [string, IAutoMovieSkinRollHelper] => [
        helper.name,
        helper,
      ],
    ),
  );
  const bound: IBoundJoint[] = joints.map(
    (joint: AutoMovieSkinJoint): IBoundJoint => {
      const helper: IAutoMovieSkinRollHelper | undefined =
        helpersByName.get(joint);
      if (helper !== undefined) {
        const parentBone: number = BONE_INDEX[helper.parent];
        const sourceBone: number = BONE_INDEX[helper.source];
        const parentRest: IAutoMovieResolvedBone | undefined =
          restBones[parentBone];
        const sourceRest: IAutoMovieResolvedBone | undefined =
          restBones[sourceBone];
        if (parentRest === undefined || sourceRest === undefined)
          return {
            joint,
            bone: -1,
            parentBone,
            sourceBone,
            helper,
            sourceRestLocal: null,
            rest: null,
          };
        const offset: IAutoMovieVector3 = rotateVector(
          parentRest.worldRotation,
          helper.rest.translation,
        );
        const worldPosition: IAutoMovieVector3 = {
          x: parentRest.worldPosition.x + offset.x,
          y: parentRest.worldPosition.y + offset.y,
          z: parentRest.worldPosition.z + offset.z,
        };
        const worldRotation: IAutoMovieQuaternion = multiply(
          parentRest.worldRotation,
          helper.rest.rotation,
        );
        return {
          joint,
          bone: -1,
          parentBone,
          sourceBone,
          helper,
          sourceRestLocal: sourceRest.localRotation,
          rest: {
            position: worldPosition,
            inverse: inverse(worldRotation),
          },
        };
      }
      const bone: number = BONE_INDEX[joint as AutoMovieHumanoidBone];
      const r: IAutoMovieResolvedBone | undefined =
        bone === undefined ? undefined : restBones[bone];
      return {
        joint,
        bone: bone ?? -1,
        parentBone: -1,
        sourceBone: -1,
        helper: null,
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
  const output: IJointTransform[] = bound.map(
    (): IJointTransform => ({
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      translation: { x: 0, y: 0, z: 0 },
      dual: { x: 0, y: 0, z: 0, w: 0 },
    }),
  );
  return (posed: readonly IAutoMovieResolvedBone[]): readonly IJointTransform[] => {
    const posedBones: IAutoMovieResolvedBones = indexResolvedBones(posed);
    for (let i: number = 0; i < bound.length; ++i) {
      const entry: IBoundJoint = bound[i]!;
      let worldPosition: IAutoMovieVector3;
      let worldRotation: IAutoMovieQuaternion;
      if (entry.helper !== null) {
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
        const offset: IAutoMovieVector3 = rotateVector(
          parentPosed.worldRotation,
          entry.helper.rest.translation,
        );
        worldPosition = {
          x: parentPosed.worldPosition.x + offset.x,
          y: parentPosed.worldPosition.y + offset.y,
          z: parentPosed.worldPosition.z + offset.z,
        };
        worldRotation = multiply(parentPosed.worldRotation, helperLocal);
      } else {
        const p: IAutoMovieResolvedBone | undefined =
          entry.bone >= 0 ? posedBones[entry.bone] : undefined;
        if (entry.rest === null || p === undefined)
          throw new Error(
            `skin joint "${entry.joint}" is missing from the ${entry.rest === null ? "rest" : "posed"} bones`,
          );
        worldPosition = p.worldPosition;
        worldRotation = p.worldRotation;
      }
      const rotation: IAutoMovieQuaternion = multiply(
        worldRotation,
        entry.rest.inverse,
      );
      const turned: IAutoMovieVector3 = rotateVector(
        rotation,
        entry.rest.position,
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
    }
    return output;
  };
}
