/** The `kind: "jet"` variant of `IPrepared`. */
export interface IAutoMovieLoftSectionLegacyPreparedJet {
  /**
   * Coefficient values and both physical station derivative rows are
   * available.
   */
  kind: "jet";

  /**
   * Number of periodic spline controls per local coordinate; every derivative
   * row has the same 2 * order layout.
   */
  order: number;

  /**
   * Value, first physical-station derivative and second physical-station
   * derivative rows, in mm, mm/mm and 1/mm. These are not derivatives of the
   * normalized Hermite interval parameter.
   */
  rows: readonly [number[], number[], number[]];
}
