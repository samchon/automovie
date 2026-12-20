import { AutoMovieGeometryKeyframeSearch } from "@automovie/geometry";
import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

/**
 * Where an interval with the start stands, or would be inserted.
 */
export function locateMotionTrajectoryPartitionLeaf(
  leaves: readonly IAutoMovieMotionTrajectoryPartition.ILeaf[],
  start: number,
): number {
  return AutoMovieGeometryKeyframeSearch.prepareFirstAtOrAfter(
    leaves.length,
    (index: number): number => leaves[index]!.start,
  )(start);
}
