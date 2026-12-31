/**
 * One region's welded interior 1-ring topology and normalized inverse-rest-length
 * edge weights for post-contact tangential smoothing.
 *
 * A slot merges the seam copies of one place at rest, as `prepareSeamWeld`
 * finds them, so that they move identically. Ranges are compressed rows: the entries of slot `s`
 * run from `offsets[s]` to `offsets[s + 1]`.
 */
export interface IImplicitContactRings {
  /** The region's mesh vertices, strictly ascending. */
  readonly vertices: Int32Array;

  /** The welded slot of each entry of `vertices`. */
  readonly slots: Int32Array;

  /** Row offsets of `members`, length `slotCount + 1`. */
  readonly memberOffsets: Int32Array;

  /** Each slot's mesh vertices, strictly ascending within the slot. */
  readonly members: Int32Array;

  /** Row offsets of `neighbours` and `weights`, length `slotCount + 1`. */
  readonly neighbourOffsets: Int32Array;

  /** Each slot's neighbouring slots across the region's interior triangles. */
  readonly neighbours: Int32Array;

  /**
   * Normalized positive inverse-rest-length weights parallel to `neighbours`,
   * summing to 1 for every slot with at least one neighbour.
   */
  readonly weights: Float64Array;

  /**
   * 1 where the slot lies on the region's open or seam boundary (incident to
   * an edge used by only one interior triangle, or isolated); 0 inside.
   */
  readonly border: Uint8Array;
}
