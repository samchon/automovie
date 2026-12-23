/**
 * The tables of a compiled signed mesh that `spreadFlatNormals` reads and the
 * two sums it completes.
 */
export interface IFlatLineInput {
  /** Triangles without area whose three corners are distinct vertices. */
  flat: readonly number[];

  /** Distance within which two points are one, metres. */
  near: number;

  /** Vertex coordinates, three a vertex, metres. */
  corners: Float64Array;

  /** Three vertices a triangle. */
  triV: Int32Array;

  /** Three edges a triangle. */
  triE: Int32Array;

  /** Lower vertex of each edge. */
  edgeLow: Int32Array;

  /** Higher vertex of each edge. */
  edgeHigh: Int32Array;

  /** First triangle of each edge. */
  edgeTri0: Int32Array;

  /** Second triangle of each edge, -1 at a rim. */
  edgeTri1: Int32Array;

  /** Unit normal of each triangle, zero for one without area. */
  triRawN: Float64Array;

  /** Angle-weighted normal sums of the vertices, completed in place. */
  vertRawN: Float64Array;
}
