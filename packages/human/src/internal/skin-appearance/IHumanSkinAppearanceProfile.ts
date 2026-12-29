/** Cumulative preparation counts for one reader. The caller owns the counters. */
export interface IHumanSkinAppearanceProfile {
  /**
   * Number of rest-surface region scans.
   *
   * @minimum 0
   */
  regions: number;

  /**
   * Number of base pigment evaluations, excluding temporary mark covers.
   *
   * @minimum 0
   */
  tones: number;

  /**
   * Number of edits repainting at least one iris.
   *
   * @minimum 0
   */
  irises: number;
}
