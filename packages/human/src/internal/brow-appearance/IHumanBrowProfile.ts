/** Cumulative preparation counts for one painter. The caller owns the counters. */
export interface IHumanBrowProfile {
  /**
   * Number of orbital boundary scans.
   *
   * @minimum 0
   */
  margins: number;
  /**
   * Number of independently located sides.
   *
   * @minimum 0
   */
  ridges: number;
  /**
   * Number of sampled width fields.
   *
   * @minimum 0
   */
  fields: number;
  /**
   * Number of density-dependent masks.
   *
   * @minimum 0
   */
  masks: number;
}
