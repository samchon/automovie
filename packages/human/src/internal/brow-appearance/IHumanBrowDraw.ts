/** Posed buffers of one brow's strips. */
export interface IHumanBrowDraw {
  /** Three per strip vertex, metres. */
  readonly positions: Float32Array;

  /** Unit normals facing out of the skin, three per strip vertex. */
  readonly normals: Float32Array;
}
