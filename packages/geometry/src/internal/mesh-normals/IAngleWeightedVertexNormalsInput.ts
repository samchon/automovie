/** Inputs for chord-arcsin angle-weighted unit vertex normal computation. */
export interface IAngleWeightedVertexNormalsInput {
  /** Length `3 * V` vertex positions. */
  readonly vertices: Float64Array | Float32Array;

  /** Length `3 * T` triangle vertex indices. */
  readonly triangles: Int32Array | Uint32Array | Uint16Array;

  /** Optional caller-owned length `3 * V` output buffer. */
  readonly outNormals?: Float64Array;
}
