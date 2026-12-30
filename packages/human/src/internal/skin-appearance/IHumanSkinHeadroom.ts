/**
 * Room that a multiplying image needs above the skin's own colour. An image holds
 * at most one, so skin that a mark lightens is drawn on a lighter base and the
 * image takes the rest back everywhere else.
 */
export interface IHumanSkinHeadroom {
  /** Base over the skin's own colour wherever that base stays below white. */
  readonly full: readonly [number, number, number];

  /** When only the lips need room, include every triangle sharing a raised corner. */
  readonly touches?: (triangle: number) => boolean;

  /**
   * Write the base over the skin's own colour at one place, three channels.
   *
   * @param triangle Triangle number.
   * @param weights Barycentric weights. A gutter texel's may be negative.
   */
  read(
    triangle: number,
    weights: readonly [number, number, number],
    out: [number, number, number],
  ): void;
}
