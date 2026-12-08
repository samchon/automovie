import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexResolvedBones } from "../kinematics/indexResolvedBones";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import type { IBoundJoint } from "./IBoundJoint";
import type { IJointTransform } from "./IJointTransform";

export function prepareJointTransforms(
  joints: readonly AutoMovieHumanoidBone[],
  rest: readonly IAutoMovieResolvedBone[],
): (posed: readonly IAutoMovieResolvedBone[]) => IJointTransform[] {
  const restBones: IAutoMovieResolvedBones = indexResolvedBones(rest);
  const bound: IBoundJoint[] = joints.map(
    (joint: AutoMovieHumanoidBone): IBoundJoint => {
      const bone: number = BONE_INDEX[joint];
      const r: IAutoMovieResolvedBone | undefined = restBones[bone];
      return {
        joint,
        bone,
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
  return (posed: readonly IAutoMovieResolvedBone[]): IJointTransform[] => {
    const posedBones: IAutoMovieResolvedBones = indexResolvedBones(posed);
    return bound.map(({ joint, bone, rest }: IBoundJoint): IJointTransform => {
      const p: IAutoMovieResolvedBone | undefined = posedBones[bone];
      if (rest === null || p === undefined)
        throw new Error(
          `skin joint "${joint}" is missing from the ${rest === null ? "rest" : "posed"} bones`,
        );
      const rotation: IAutoMovieQuaternion = multiply(
        p.worldRotation,
        rest.inverse,
      );
      const turned: IAutoMovieVector3 = rotateVector(
        rotation,
        rest.position,
      );
      const translation: IAutoMovieVector3 = {
        x: p.worldPosition.x - turned.x,
        y: p.worldPosition.y - turned.y,
        z: p.worldPosition.z - turned.z,
      };
      const product: IAutoMovieQuaternion = multiply(
        { x: translation.x, y: translation.y, z: translation.z, w: 0 },
        rotation,
      );
      return {
        rotation,
        translation,
        dual: {
          x: product.x / 2,
          y: product.y / 2,
          z: product.z / 2,
          w: product.w / 2,
        },
      };
    });
  };
}
