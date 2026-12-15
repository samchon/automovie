/** A paired cell drawn by different or unstated backends, shown side by side. */
export interface IAutoMovieCaptureCellComparisonSideBySide {
  /** Both captures hold the cell, drawn by different or unstated backends. */
  state: "paired";

  /**
   * The stills are laid side by side without a difference image, because
   * pixels from different backends are not compared.
   */
  mode: "side-by-side";

  /** Cell name in this capture. */
  current: string;

  /** Cell name in the earlier round. */
  earlier: string;
}
