import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A digit's phalanges as the points of its joints and its tip, world metres, on
 * posed bones.
 */
export function prepareReadHumanDigitPhalanges(
  chain: IAutoMovieCurlChainUntilContact.IChain,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  const indices: number[] = chain.bones.map(
    (b: AutoMovieHumanoidBone): number => AutoMovieCoreBoneIndex[b],
  );
  const end: number = indices.at(-1)!;
  const tip: IAutoMovieVector3 = chain.tip;
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => {
    const last: IAutoMovieResolvedBone = bones[end]!;
    return [
      ...indices.map(
        (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
      ),
      AutoMovieCoreVector3.add(
        last.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(last.worldRotation, tip),
      ),
    ];
  };
}
