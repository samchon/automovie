/** One mesh's triangle corners welded into topology identities. */
export interface IWeldMeshCornersResult {
  /**
   * The mesh's triangle index run, borrowed as `triangleIndicesOf` returns
   * it.
   */
  indices: number[] | Uint16Array | Uint32Array;

  /**
   * Each index entry's identity, an integer in `[0, identities)`, or -1 for
   * every corner of a degenerate triangle.
   */
  corners: number[];

  /**
   * Ascending ordinals of the degenerate triangles.
   */
  degenerate: number[];

  /**
   * How many identities the corners range over.
   */
  identities: number;
}
