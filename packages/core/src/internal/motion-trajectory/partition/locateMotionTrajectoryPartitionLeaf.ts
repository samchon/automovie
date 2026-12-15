import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";

/**
 * Where an interval with the start stands, or would be inserted.
 */
export function locateMotionTrajectoryPartitionLeaf(
  leaves: readonly IAutoMovieMotionTrajectoryPartition.ILeaf[],
  start: number,
): number {
  return AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
    leaves.length,
    (index: number): number => leaves[index]!.start,
  )(start);
}
