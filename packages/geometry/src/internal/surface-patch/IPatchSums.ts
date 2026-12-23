/** Normals and curvature sums on a patch, and what evens the sums out. */
export interface IPatchSums {
  /** Unit vertex normals, the neighbours' own where the rim keeps them. */
  normals: Float64Array;

  /** Curvature sum at each vertex, zero where the rim keeps the place alone. */
  sums: Float64Array;

  /**
   * Derivative by each curvature sum of half the integral of their squared
   * gradient, with the rim's pull.
   */
  forces: Float64Array;
}
