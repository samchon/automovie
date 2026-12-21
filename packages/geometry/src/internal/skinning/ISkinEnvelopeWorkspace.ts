/** Caller-owned scratch buffers for allocation-free skin pose envelope culling. */
export interface ISkinEnvelopeWorkspace {
  rotations: Uint32Array;
  imageX: Float64Array;
  imageY: Float64Array;
  imageZ: Float64Array;
  reaches: Float64Array;
}
