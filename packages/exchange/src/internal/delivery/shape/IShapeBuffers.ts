/** Prepared template views that have not been materialized as ordinary arrays. */
export interface IShapeBuffers {
  readonly positions?: Float32Array;
  readonly normals?: Float32Array;
  readonly uvs?: Float32Array;
  readonly colors?: Float32Array;
  readonly reliefWeights?: Float32Array;
  readonly indices?: Uint16Array | Uint32Array;
}
