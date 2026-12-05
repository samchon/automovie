import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IHumanColliderPlacementMinimaSelection,
} from "./IHumanColliderPlacementMinimaSelection";
import type {
  IPreparedHumanColliderSegmentMinimum as IPreparedSegment,
} from "./IPreparedHumanColliderSegmentMinimum";
import {
  prepareHumanColliderSegmentMinimum as prepareSegmentMinimum,
} from "./prepareHumanColliderSegmentMinimum";

/**
 * Place the demanded segments and reduce their scalar bounds.
 * Parameter segments: The neutral segments, in their order.
 * Parameter selection: The groups the minima are of; the whole list when absent.
 * Returns: The reader of each group's minimum from posed bones.
 */
export function prepareHumanColliderPlacementMinima(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  selection?: IHumanColliderPlacementMinimaSelection,
): (bones: IAutoMovieResolvedBones) => number[] {
  const count: number = selection?.count ?? 1;
  const demanded: IDemanded[] = [];
  for (const segment of segments) {
    const index: number =
      AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
    const groups: readonly number[] | undefined = selection?.membership[index];
    if (selection !== undefined && groups === undefined) continue;
    demanded.push({
      index,
      groups: groups ?? [0],
      minimum: prepareSegmentMinimum(segment),
    });
  }
  return (bones: IAutoMovieResolvedBones): number[] => {
    const result: number[] = new Array<number>(count).fill(Infinity);
    for (const { index, groups, minimum } of demanded) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed === undefined) continue;
      const lowest: number = minimum(posed);
      for (const group of groups)
        result[group] = Math.min(result[group]!, lowest);
    }
    return result;
  };
}

/**
 * A demanded segment, its bone's place in the posed list and its groups.
 */
interface IDemanded extends IPreparedSegment {
  groups: readonly number[];
}
