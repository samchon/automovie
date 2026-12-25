import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

/**
 * Reusable compressed-sparse-column scatter plan for mass-program constraint matrices.
 *
 * Preserves explicit zeros, duplicate `(row, column)` multiplicities summed in declared order,
 * and exact index patterns across consecutive numeric updates.
 */
export interface IMassCscPlan {
  readonly rows: number;
  readonly columns: number;
  readonly entryRows: Int32Array;
  readonly entryCols: Int32Array;
  readonly slots: Int32Array;
  readonly matrix: AutoMovieGeometrySparseQuadratic.IMatrix;
  readonly fill: (entryVals: Float64Array, entryCount: number) => void;
  readonly matches: (
    rows: number,
    columns: number,
    entryRows: Int32Array,
    entryCols: Int32Array,
    entryCount: number,
  ) => boolean;
}
