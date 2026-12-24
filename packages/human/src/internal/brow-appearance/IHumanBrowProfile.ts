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
  lines: number;

  /**
   * Number of brows grown, one per side and thickness or density change.
   *
   * @minimum 0
   */
  hairs: number;
}
