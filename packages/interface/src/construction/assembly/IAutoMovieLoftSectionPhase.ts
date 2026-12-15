/**
 * Local section value and its first two phase partials at a fixed station, in
 * the section's u/v chart before frame, lift and relief.
 *
 * Spline-basis sections use their periodic correspondence phase. Native
 * sections use polar phase. Both are in radians.
 */
export interface IAutoMovieLoftSectionPhase {
  /** Position [u, v] in section-chart millimetres. */
  p: [number, number];

  /** First phase partial of [u, v], in millimetres per radian. */
  t: [number, number];

  /**
   * Second phase partial of [u, v], in millimetres per squared radian. A native
   * G1 join can supply a sided value.
   */
  tt: [number, number];
}
