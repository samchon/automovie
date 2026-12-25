import type { IMeshChartAssignment } from "./IMeshChartAssignment";
import type { IMeshChartOverlap } from "./IMeshChartOverlap";
import type { IMeshChartPartitionResult } from "./IMeshChartPartitionResult";

/**
 * Verify that named face-chart assignments form an exact disjoint, exhaustive
 * partition of `[0, faceCount - 1]` with zero duplicate claims and zero
 * unassigned faces.
 *
 * @reference [GNM](https://github.com/google/GNM): the check of a partition into
 * charts, `gnm/shape/gnm_udim.py:87-127` at 786bc242b0c3 (Apache-2.0)
 */
export function validateMeshChartPartition(
  faceCount: number,
  assignments: readonly IMeshChartAssignment[],
): IMeshChartPartitionResult {
  const owner: Int32Array = new Int32Array(Math.max(0, faceCount)).fill(-1);
  const overlaps: IMeshChartOverlap[] = [];
  const outOfRangeFaces: { readonly chartId: string; readonly faceIndex: number }[] = [];

  for (let chartIdx: number = 0; chartIdx < assignments.length; ++chartIdx) {
    const { chartId, faceIndices } = assignments[chartIdx]!;
    for (let i: number = 0; i < faceIndices.length; ++i) {
      const f: number = faceIndices[i]!;
      if (f < 0 || f >= faceCount || Math.floor(f) !== f) {
        outOfRangeFaces.push({ chartId, faceIndex: f });
        continue;
      }
      const prev: number = owner[f]!;
      if (prev !== -1) {
        overlaps.push({
          faceIndex: f,
          existingChart: assignments[prev]!.chartId,
          collidingChart: chartId,
        });
        continue;
      }
      owner[f] = chartIdx;
    }
  }

  const unassignedFaces: number[] = [];
  for (let f: number = 0; f < faceCount; ++f) {
    if (owner[f] === -1) unassignedFaces.push(f);
  }

  return {
    valid:
      overlaps.length === 0 &&
      outOfRangeFaces.length === 0 &&
      unassignedFaces.length === 0,
    overlaps,
    outOfRangeFaces,
    unassignedCount: unassignedFaces.length,
    unassignedFaces,
  };
}
