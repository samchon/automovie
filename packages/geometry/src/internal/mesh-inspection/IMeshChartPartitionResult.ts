import type { IMeshChartOverlap } from "./IMeshChartOverlap";

/** Disjointness and exhaustiveness check result for a mesh chart partition. */
export interface IMeshChartPartitionResult {
  readonly valid: boolean;
  readonly overlaps: readonly IMeshChartOverlap[];
  readonly outOfRangeFaces: readonly {
    readonly chartId: string;
    readonly faceIndex: number;
  }[];
  readonly unassignedCount: number;
  readonly unassignedFaces: readonly number[];
}
