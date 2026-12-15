import type { IAutoMovieRasterComparison } from "../scene/IAutoMovieRasterComparison";

/** A paired cell drawn by the same backend, compared pixel by pixel. */
export interface IAutoMovieCaptureCellComparisonDifference {
  /**
   * Both captures hold the cell and their stills were measured against each
   * other.
   */
  state: "paired";

  /** Both stills came from the same backend, so pixels are compared. */
  mode: "difference";

  /** Cell name in this capture. */
  current: string;

  /** Cell name in the earlier round. */
  earlier: string;

  /** Pixels whose largest channel difference exceeds the tolerance. */
  changed: number;

  /** `changed` over the pixel count. */
  ratio: number;

  /** Largest channel difference in bytes. */
  maximum: number;

  /**
   * Smallest box holding every changed pixel, inclusive pixel bounds, or null
   * when none changed.
   */
  bounds: IAutoMovieRasterComparison.IBounds | null;

  /** File name of the difference image, or null when no pixel changed. */
  difference: string | null;
}
