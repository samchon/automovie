/** Cumulative preparation counts for one brow reader. The caller owns them. */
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
   * Number of strip sets built, one per side and thickness change.
   *
   * @minimum 0
   */
  strips: number;
}
