/** The `kind: "debt"` variant of `ISource`. */
export interface IAutoMovieHumanArmCurveSpecSourceDebt {
  /** Unsourced value kept visibly as debt. */
  kind: "debt";
  /**
   * Why this declared construction is needed when no measured datum is
   * available.
   */
  reason: string;
}
