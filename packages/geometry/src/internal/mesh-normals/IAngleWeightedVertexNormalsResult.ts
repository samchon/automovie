/** Result of chord-arcsin angle-weighted unit vertex normal computation. */
export interface IAngleWeightedVertexNormalsResult {
  /** Length `3 * V` unit vertex normals (`[0, 0, 0]` for isolated/degenerate vertices). */
  readonly normals: Float64Array;

  /** Count of isolated or degenerate vertices with zero accumulated normal. */
  readonly degenerateVertexCount: number;
}
