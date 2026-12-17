/** Cumulative preparation counts for one reader. The caller owns the counters. */
export interface IHumanSkinAppearanceProfile {
  /**
   * Number of rest-surface region scans.
   *
   * @minimum 0
   */
  regions: number;

  /**
   * Number of pigmentation evaluations, each writing new body factors.
   *
   * @minimum 0
   */
  tones: number;

  /**
   * Number of iris repaints of both globes.
   *
   * @minimum 0
   */
  irises: number;
}
