/** Share of the vermilion over the triangles of one rest skin. */
export interface IHumanLipTexels {
  /** One per triangle that may carry vermilion. */
  readonly triangles: Uint8Array;

  /**
   * Share in `[0, 1]` at a place on such a triangle.
   *
   * @param weights Barycentric weights. A gutter texel's may be negative.
   */
  weigh(triangle: number, weights: readonly [number, number, number]): number;

  /** Depth of the fold between the lips at such a place, by the same weights. */
  fold(triangle: number, weights: readonly [number, number, number]): number;
}
