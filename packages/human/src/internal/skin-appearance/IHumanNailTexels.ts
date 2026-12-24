/** Colour of the nails over the triangles of one rest skin, as an image multiplies it. */
export interface IHumanNailTexels {
  /** One per triangle that touches a nail. */
  readonly triangles: Uint8Array;

  /**
   * Share of the nail in `[0, 1]` at a place on such a triangle. It ends on the
   * free border and not on the steps of the mesh behind it.
   *
   * @param weights Barycentric weights. A gutter texel's may be negative.
   */
  weigh(triangle: number, weights: readonly [number, number, number]): number;

  /**
   * Write the wanted colour over that of the vertices at one place on such a
   * triangle, three linear channels in `[0, 1]`.
   *
   * @param weights Barycentric weights. A gutter texel's may be negative.
   */
  read(
    triangle: number,
    weights: readonly [number, number, number],
    out: [number, number, number],
  ): void;
}
