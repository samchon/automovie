/**
 * One region's interior surface over its welded vertices, for relaxing a
 * contact displacement across the region's own skin.
 *
 * A slot is one welded vertex: the region's mesh vertices sharing a rest
 * position within the 1 µm weld. Ranges are compressed rows: the entries of
 * slot `s` run from `offsets[s]` to `offsets[s + 1]`.
 */
export interface IImplicitRegionRings {
  /** The region's mesh vertices, ascending. */
  readonly vertices: Int32Array;

  /** The slot of each entry of `vertices`. */
  readonly slots: Int32Array;

  /** Row offsets of `members`, one more than the slot count. */
  readonly memberOffsets: Int32Array;

  /** Each slot's mesh vertices, ascending within the slot. */
  readonly members: Int32Array;

  /** Row offsets of `neighbours`. */
  readonly neighbourOffsets: Int32Array;

  /** Each slot's neighbouring slots across the region's interior triangles. */
  readonly neighbours: Int32Array;

  /** Row offsets of `faces`. */
  readonly faceOffsets: Int32Array;

  /** Each slot's interior triangles, as indices into `corners / 3`. */
  readonly faces: Int32Array;

  /** The slots of each interior triangle's corners, `[a, b, c, ...]`. */
  readonly corners: Int32Array;

  /**
   * 1 where the slot lies on the region's border: on an edge that one
   * interior triangle alone uses, or with no neighbouring slot.
   */
  readonly border: Uint8Array;
}
