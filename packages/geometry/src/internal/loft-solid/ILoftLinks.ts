/** Neighbours of every vertex of a loft and the ways to them, each once. Vertices on one place are one. */
export interface ILoftLinks {
  /** First vertex on the same place. */
  readonly same: Int32Array;
  readonly offsets: Int32Array;
  readonly neighbors: Int32Array;
  readonly weights: Float64Array;
}
