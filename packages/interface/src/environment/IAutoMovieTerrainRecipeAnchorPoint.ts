/** A reference to a named environment frame. */
export interface IAutoMovieTerrainRecipeAnchorPoint {
  /**
   * Discriminant of the frame reference; may be omitted, in which case the
   * present `anchor` identifies it.
   */
  type?: "anchor";
  /** Entry and successive anchor names. Each segment preserves embedded slashes. */
  readonly anchor: readonly [entry: string, ...anchors: string[]];
  /** Never present: a frame reference states no local X. */
  readonly x?: never;
  /** Never present: a frame reference states no local Z. */
  readonly z?: never;
  /** Never present: a frame reference states no local height. */
  readonly height?: never;
}
