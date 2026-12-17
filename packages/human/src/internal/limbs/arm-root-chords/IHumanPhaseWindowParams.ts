/**
 * Periodic angular window parameters on the circle `[0, 2pi)` for modulating
 * circumferential blend chords across a localized anatomical fold or return.
 *
 * Provisional representation: centre, reach, and falloff angles are geometric
 * surrogate coordinates (`ESTIMATE`) calibrated on single-specimen shoulder
 * sections rather than derived from live axillary-fold fascia margins.
 */
export interface IHumanPhaseWindowParams {
  /** Window centre phase in the child section's polar chart, rad. */
  readonly centreRad: number;
  /**
   * Angular half-reach from the centre to the window's outer support edge, rad (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly reachRad: number;
  /**
   * Transition width over which the C2 quintic envelope eases from 0 to 1, rad (positive).
   *
   * @exclusiveMinimum 0
   */
  readonly falloffRad: number;
}
