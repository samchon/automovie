import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    (b: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[b],
  );
  const end: number = indices.at(-1)!;
  const tip: IAutoMovieVector3 = chain.tip;
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => {
    const last: IAutoMovieResolvedBone = bones[end]!;
    return [
      ...indices.map(
        (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
      ),
      AutoMovieEngineVector3.add(
        last.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(last.worldRotation, tip),
      ),
    ];
  };
}
