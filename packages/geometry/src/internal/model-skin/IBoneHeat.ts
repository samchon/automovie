/** How far a surface follows each bone. */
export interface IBoneHeat {
  /** For each bone, the weight at each vertex. They add up to one at a vertex. */
  readonly weights: readonly Float64Array[];

  /**
   * One vertex of each connected piece that sees no bone. Such a piece takes heat from its
   * nearest bones all the same.
   */
  readonly blind: readonly number[];
}
