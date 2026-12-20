/** How one skin face carries a point of cloth. */
export interface IGarmentBind {
  /** Skin rows of the face, outward: the corner nearest to the point, then on. */
  readonly rows: readonly [number, number, number];

  /** Share of the point this face carries. */
  readonly influence: number;

  /**
   * Weights of the rows at the point's foot on the plane of the face. They add
   * up to one and may be negative.
   */
  readonly weights: readonly [number, number, number];

  /** Signed distance in metres from the foot along the face's normal. */
  readonly rise: number;
}
