import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IHumanSkinCharts } from "./IHumanSkinCharts";

/**
 * Verify that segmented skin charts form a strictly disjoint, exhaustive
 * partition of all triangles with zero overlaps and zero unassigned faces.
 *
 * Delegates to `AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition`
 * (`google/GNM@786bc242b0c37c40009c585baf5de4a3ee1c4539`, Apache-2.0,
 * `gnm/shape/gnm_udim.py:87-127`).
 *
 * @param faceCount Number of triangles in the unwrapped surface.
 * @param charts Segmented chart assignment table.
 */
export function validateHumanSkinChartPartition(
  faceCount: number,
  charts: Pick<IHumanSkinCharts, "count" | "chart">,
): void {
  if (charts.chart.length !== faceCount)
    throw new RangeError(
      `Skin chart assignment count ${charts.chart.length} does not match face count ${faceCount}.`,
    );
  const counts: Int32Array = new Int32Array(Math.max(0, charts.count));
  for (let f: number = 0; f < faceCount; ++f) {
    const c: number = charts.chart[f]!;
    if (c >= 0 && c < charts.count) counts[c] = counts[c]! + 1;
  }
  const buckets: Int32Array[] = Array.from(
    { length: Math.max(0, charts.count) },
    (_: unknown, c: number): Int32Array => new Int32Array(counts[c]!),
  );
  const cursors: Int32Array = new Int32Array(Math.max(0, charts.count));
  for (let f: number = 0; f < faceCount; ++f) {
    const c: number = charts.chart[f]!;
    if (c < 0 || c >= charts.count) continue;
    const at: number = cursors[c]!;
    buckets[c]![at] = f;
    cursors[c] = at + 1;
  }
  const check: ReturnType<
    typeof AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition
  > = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
    faceCount,
    buckets.map((
      faceIndices: Int32Array,
      c: number,
    ): { readonly chartId: string; readonly faceIndices: Int32Array } => ({
      chartId: `skin.chart.${c}`,
      faceIndices,
    })),
  );
  if (!check.valid)
    throw new Error(
      `Invalid skin chart partition: ${check.overlaps.length} overlaps, ${check.outOfRangeFaces.length} out-of-range, ${check.unassignedCount} unassigned.`,
    );
}
