import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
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
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const b: IAutoMovieResolvedBone = bones[index]!;
    return AutoMovieEngineVector3.add(
      b.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(b.worldRotation, local),
    );
  };
}
