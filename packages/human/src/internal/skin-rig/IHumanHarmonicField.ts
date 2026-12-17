/** A cotangent Dirichlet system over welded skin vertices. */
export interface IHumanHarmonicField {
  /** Free node index for a canonical vertex, or -1 when it is fixed. */
  unknown: Int32Array;

  /** Canonical vertex for each free node. */
  nodes: readonly number[];

  /** Visit edges from free nodes to fixed canonical vertices. */
  boundary: (
    visit: (i: number, vertex: number, weight: number) => void,
  ) => void;

  /** Extend one weighted boundary sum to the free nodes. */
  solve: (rhs: Float64Array) => Float64Array;

  /**
   * Extend three weighted boundary sums simultaneously in lockstep, sharing one
   * CSR matrix traversal per iteration with bit-identical results to three
   * independent `solve()` calls.
   */
  solve3: (
    rhs0: Float64Array,
    rhs1: Float64Array,
    rhs2: Float64Array,
  ) => [Float64Array, Float64Array, Float64Array];
}
