import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/**
 * Where an interval with the start stands, or would be inserted.
 */
export function locateMotionTrajectoryPartitionLeaf(
  leaves: readonly IAutoMovieMotionTrajectoryPartition.ILeaf[],
  start: number,
): number {
  return AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
    leaves.length,
    (index: number): number => leaves[index]!.start,
  )(start);
}
