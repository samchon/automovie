/**
 * One region's skin as a graph of points, for moves along the skin.
 *
 * Vertices at one rest place are one point, so an attribute seam stays closed.
 */
export interface IImplicitSheet {
  /** Each region vertex's point. */
  readonly pointOf: ReadonlyMap<number, number>;

  /** Each point's vertices, lowest first. */
  readonly copies: readonly (readonly number[])[];

  /**
   * Each point's neighbours in order around it, empty at the region's border
   * where the ring does not close.
   */
  readonly rings: readonly (readonly number[])[];

  /**
   * Each ring's mean value coordinates of its point in the point's rest tangent
   * plane, summing to one.
   */
  readonly shares: readonly (readonly number[])[];
}
