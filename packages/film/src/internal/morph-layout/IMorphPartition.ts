/**
 * Triangles of a mesh grouped into the pieces that are drawn.
 *
 * Piece 0 has no targets and piece `r + 1` has the targets of region `r`. When
 * the mesh has contact, the same pieces follow once more for the triangles that
 * contact may move, `regions.length + 1` later.
 */
export interface IMorphPartition {
  /** Targets of each region in their order on the mesh. */
  readonly regions: readonly (readonly number[])[];
  /** Triangles in the order of their pieces. */
  readonly order: Int32Array;
  /** Place of the first triangle of each piece in `order`, then the end. */
  readonly start: Int32Array;
}
