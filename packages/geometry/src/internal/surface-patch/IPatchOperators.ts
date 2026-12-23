/** The discrete Laplacian of a patch in its own metric. */
export interface IPatchOperators {
  /** Stiffness: each vertex's nonzero entries by column, symmetric. */
  stiffness: Map<number, number>[];

  /** Area that belongs to each vertex. */
  areas: Float64Array;
}
