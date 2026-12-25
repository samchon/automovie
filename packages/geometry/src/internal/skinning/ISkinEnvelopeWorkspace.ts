/** Caller-owned scratch buffers for allocation-free skin pose envelope culling. */
export interface ISkinEnvelopeWorkspace {
  imageX: Float64Array;
  imageY: Float64Array;
  imageZ: Float64Array;
  reaches: Float64Array;
}
