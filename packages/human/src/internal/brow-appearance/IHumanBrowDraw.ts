/** Posed buffers of one brow's hairs. */
export interface IHumanBrowDraw {
  /** Three per ribbon vertex, metres. */
  readonly positions: Float32Array;

  /** Unit normals facing out of the skin, three per ribbon vertex. */
  readonly normals: Float32Array;
}
