/**
 * Depth as grey linear in camera distance: `clamp(1 - viewZ / rangeMetres, 0,
 * 1)`, near bright, black at and beyond the range and for the background.
 */
export interface IAutoMovieControlRecordDepthLinear {
  /** The pass. */
  pass: "depth";

  /** Linear normalization over a fixed metric range. */
  kind: "linear";

  /** Camera-space distance in metres that maps to black. */
  rangeMetres: number;
}
