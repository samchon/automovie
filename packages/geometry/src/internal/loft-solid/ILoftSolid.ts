/** One lofted part, sampled for distance queries. */
export interface ILoftSolid {
  readonly detail: number;
  /** Rings of equal size, between the start and the end point if it has them. */
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  /** Sketch number along the part and share around it, per vertex. */
  readonly charts: Float64Array;
  /** Cumulative mean chord lengths of the authored columns, including closure. */
  readonly phases?: readonly number[];
  /** Place of each sketch on the scale of `ILoftSolidSketch.places`. */
  readonly places?: readonly number[];
  /** Sketches after which a ring comes back to the first. Zero for open lofts. */
  readonly period: number;
  /** Farthest that the curved surface stands off its flat triangles. */
  readonly rise: number;
  /** True where the chart's order had to be reversed for outward triangles. */
  readonly reversed?: boolean;
  readonly triangles: Int32Array;
  /** Unsplit section cells at the first slot of each grid span in the hierarchy. */
  readonly sections?: Int32Array;
  /** Bounds of the hierarchy's nodes, six numbers each, the root first. */
  readonly bounds: Float64Array;
  /** Two numbers per node: children, or first triangle and negative count. */
  readonly nodes: Int32Array;
  /** Area vector, centre and radius per node, seven numbers each. */
  readonly dipoles: Float64Array;
  /**
   * Summed triangle area per node. It bounds what a node's dipole leaves out,
   * so a solid without it sums every triangle.
   */
  readonly areas?: Float64Array;
  /**
   * Optional precomputed per-triangle projection coefficients (16 `Float64`s
   * per reordered triangle), matching `prepareLoftTriangleCoeffs`.
   */
  readonly triangleCoeffs?: Float64Array;
  /**
   * Optional conservative oriented slab bounds per BVH node (5 `Float64`s per
   * node: `[ux, uy, uz, lo, hi]`), matching `prepareLoftNodeSlabs`.
   */
  readonly nodeSlabs?: Float64Array;
  /**
   * Optional ordered indices of vertices referenced by no triangle in `triangles`.
   * Precomputed once during grid construction so neighbor queries skip full corner scans.
   */
  readonly loose?: Int32Array;
}
