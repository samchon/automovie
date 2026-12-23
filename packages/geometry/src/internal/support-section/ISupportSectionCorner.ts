/** One corner of a section: the two faces that meet and every plane through it. */
export interface ISupportSectionCorner {
  /** Original ordinals of all planes that pass through the corner, ascending. */
  tight: number[];

  /** The lowest pair of those planes that is not parallel. */
  pair: [number, number];
}
