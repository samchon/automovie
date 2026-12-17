import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";

/**
 * Register the template body weight surface by homologous rest joints and query its
 * Wendland C2 donor rows into a `Map<AutoMovieSkinJoint, number>`.
 *
 * Delegates to `prepareHumanBodyWeightSlotQuery` so all callers share one
 * thin-plate spline, angle-weighted pseudonormal BVH, Abdrashitov et al. 2023
 * trust gate (5% diagonal and 35 degrees) and 32-NN Wendland C2 kernel.
 */
export function prepareHumanBodyWeightQuery(
  source: IHumanBodyWeightSource,
  target: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>,
  diagonal: number,
): (
  point: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  row: Map<AutoMovieSkinJoint, number>,
) => boolean {
  const slotQuery: ReturnType<typeof prepareHumanBodyWeightSlotQuery> =
    prepareHumanBodyWeightSlotQuery(source, target, diagonal);
  const sourceCount: number = source.palette.length;
  const scratch: IHumanBodyWeightSlotScratch = {
    values: new Float64Array(sourceCount),
    used: new Int32Array(sourceCount),
    count: 0,
  };
  return (
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    row: Map<AutoMovieSkinJoint, number>,
  ): boolean => {
    row.clear();
    if (!slotQuery(point, normal, scratch)) return false;
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    const usedCount: number = scratch.count;
    for (let i: number = 0; i < usedCount; ++i) {
      const slot: number = used[i]!;
      row.set(source.palette[slot]!, values[slot]!);
    }
    return row.size > 0;
  };
}
