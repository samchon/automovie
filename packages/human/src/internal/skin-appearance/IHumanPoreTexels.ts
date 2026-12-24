/** Hollows of the skin over the triangles of one rest skin. */
export interface IHumanPoreTexels {
  /** One per triangle that may carry them. */
  readonly triangles: Uint8Array;

  /**
   * Share of a full hollow at a place on such a triangle, below zero where the
   * skin lies higher than its mean.
   *
   * @param weights Barycentric weights. A gutter texel's may be negative.
   * @param vermilion Share of the vermilion there, which has no pores.
   */
  depth(
    triangle: number,
    weights: readonly [number, number, number],
    vermilion: number,
  ): number;
}
