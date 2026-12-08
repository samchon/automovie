import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";

/**
 * A pair's gap at a posture.
 * Parameter pair: The pair.
 * Returns: The reader of the gap and the closest points from the posed bones.
 */
export function prepareHumanFitPairGap(
  pair: IHumanFitPairsPair,
): (bones: IAutoMovieResolvedBones) => IHumanFitPairsGap {
  const aBone: number = AutoMovieEngineBoneIndex[pair.a.bone];
  const aEnd: number = AutoMovieEngineBoneIndex[pair.a.end];
  const bBone: number = AutoMovieEngineBoneIndex[pair.b.bone];
  const bEnd: number = AutoMovieEngineBoneIndex[pair.b.end];
  const aRadius: number = pair.a.radius;
  const bRadius: number = pair.b.radius;
  return (bones: IAutoMovieResolvedBones): IHumanFitPairsGap => {
    const w: IAutoMovieClosestSegmentPoints =
      AutoMovieEngineMath.closestPointsBetweenSegments(
        bones[aBone]!.worldPosition,
        bones[aEnd]!.worldPosition,
        bones[bBone]!.worldPosition,
        bones[bEnd]!.worldPosition,
      );
    return {
      distance: w.distance - aRadius - bRadius,
      a: w.pointA,
      b: w.pointB,
    };
  };
}
