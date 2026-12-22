import type { IHumanCanonicalPartChart } from "./IHumanCanonicalPartChart";
import type { IHumanEyeChartPartition } from "./IHumanEyeChartPartition";

/** Validated canonical semantic UV/UDIM partition across a human figure's parts. */
export interface IHumanCanonicalUvPartition {
  /** Total triangles across all included human parts. */
  readonly totalFaces: number;

  /** Per-part canonical chart assignments in deterministic table order. */
  readonly charts: readonly IHumanCanonicalPartChart[];

  /** Split eye interior/exterior partitions for each present eye globe. */
  readonly eyes: readonly IHumanEyeChartPartition[];
}
