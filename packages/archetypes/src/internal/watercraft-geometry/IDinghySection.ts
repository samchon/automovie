/**
 * One transverse hull section: its station along +Z, half-beam at the rim and
 * keel height, metres.
 */
export interface IDinghySection {
  /**
   * Station along the hull, metres from midships.
   */
  z: number;

  /**
   * Half-beam at the sheer, metres.
   */
  half: number;

  /**
   * Keel height relative to the waterline, metres.
   */
  keel: number;
}
