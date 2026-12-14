import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitBalanceRider } from "../IHumanFitBalanceRider";

/**
 * A corner riding its bone.
 * Parameter rider: The corner.
 * Returns: The reader of its world point on posed bones.
 */
export function preparePlaced({
  bone,
  local,
}: IHumanFitBalanceRider): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const index: number = AutoMovieCoreBoneIndex[bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const b: IAutoMovieResolvedBone = bones[index]!;
    return AutoMovieCoreVector3.add(
      b.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(b.worldRotation, local),
    );
  };
}
