/** Data and callback contracts shared by the WeldMeshVertices operations. */
export namespace IAutoMovieWeldMeshVertices {
  /**
   * Number the distinct points of finite XYZ tuples in first-occurrence order.
   * A vertex as close to an earlier point along each axis as 1e-12 of the
   * largest coordinate, the rounding positions of that size bring, stands at
   * that point. An incomplete tuple throws. A label is the exact position of
   * the first vertex at its point, and both signs of zero read `0`.
   */
  export interface IResult {
    /** Distinct `x,y,z` positions in first-occurrence order. */
    labels: string[];

    /** One label ordinal per input XYZ tuple, in the original vertex order. */
    vertices: number[];
  }
}
