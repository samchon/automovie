/**
 * Sparse row-major (CSR) Catmull-Clark stencil matrix over a cage's vertices.
 *
 * Each row `r` holds linear weights over cage columns `0 .. columnCount - 1`
 * at `indices[offsets[r] .. offsets[r + 1] - 1]`.
 */
export interface ISubdivisionStencilRows {
  readonly rowCount: number;
  readonly columnCount: number;
  readonly offsets: Int32Array;
  readonly indices: Int32Array;
  readonly weights: Float64Array;
}
