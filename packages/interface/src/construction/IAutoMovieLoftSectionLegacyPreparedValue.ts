/** The `kind: "value"` variant of `IPrepared`. */
export interface IAutoMovieLoftSectionLegacyPreparedValue {
  /**
   * Only coefficient values were prepared; jet evaluation must refuse this
   * variant.
   */
  kind: "value";

  /**
   * Number of periodic spline controls per local coordinate, inherited from
   * the admitted chain or endpoint family.
   */
  order: number;

  /**
   * One complete local coefficient row in millimetres, with 2 * order
   * entries.
   */
  rows: readonly [number[]];
}
