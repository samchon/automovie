/** What is kept at the boundary vertices, read once from the input. */
export interface IPatchRim {
  /** Next vertex along the boundary, for each boundary vertex. */
  next: Int32Array;

  /**
   * Derivatives kept at each vertex: 0 the position alone, 1 the tangent plane,
   * 2 the curvature too. A vertex keeps what both its segments keep.
   */
  order: Uint8Array;

  /** Unit normals of the neighbour at the vertices, zero where none is kept. */
  normals: Float64Array;

  /**
   * Curvature sums the patch starts with at the vertices of order 1 and 2: the
   * neighbour's own, or without them the bending along the boundary alone.
   */
  curvatures: Float64Array;

  /** Gauss curvatures at the vertices of order 1 and 2, read the same way. */
  gauss: Float64Array;

  /**
   * Integral over the boundary of the outward direction in the surface times
   * the vertex's linear hat function: the flux of the position's gradient
   * through the rim, which is a unit vector because the patch lies in the
   * neighbour's tangent plane there.
   */
  flux: Float64Array;
}
