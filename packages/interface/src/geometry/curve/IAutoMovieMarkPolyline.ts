/** A line through places in order. */
export interface IAutoMovieMarkPolyline {
  /** Discriminant. */
  type: "polyline";

  /**
   * Flat xyz in metres, at least two triples, without a repeated closing
   * point.
   *
   * @minItems 6
   */
  points: number[];

  /** Whether the last place joins the first. */
  closed: boolean;
}
