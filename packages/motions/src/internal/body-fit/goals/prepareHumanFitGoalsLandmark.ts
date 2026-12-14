import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPart } from "./prepare-human-fit-goals-landmark/IPart";

/**
 * World mean with the original ordered sums in one owned accumulator; no
 * borrowed bone or point vector is changed.
 */
export function prepareHumanFitGoalsLandmark(
  points: IAutoMovieMotionHumanFitGoals.Landmark,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const parts: IPart[] = points.map(
    (point): IPart => ({
      index: AutoMovieCoreBoneIndex[point.bone],
      bone: point.bone,
      point: point.point,
    }),
  );
  const share: number = 1 / points.length;
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const part of parts) {
      const bone: IAutoMovieResolvedBone | undefined = bones[part.index];
      if (bone === undefined)
        throw new Error(`A landmark's bone ${part.bone} is absent`);
      const placed: IAutoMovieVector3 =
        part.point === undefined
          ? bone.worldPosition
          : AutoMovieCoreVector3.add(
              bone.worldPosition,
              AutoMovieCoreQuaternion.rotateVector(
                bone.worldRotation,
                part.point,
              ),
            );
      sum.x = sum.x + placed.x;
      sum.y = sum.y + placed.y;
      sum.z = sum.z + placed.z;
    }
    return AutoMovieCoreVector3.scale(sum, share);
  };
}
