/** The grid on which a sweep at rest is measured, with what every pose of it reads again. */
export interface ISweepVolumeGrid {
  /** Sections along the sweep. */
  readonly steps: number;

  /** Readings round each section. */
  readonly directions: number;

  /** Area and first moments of each section before its scale. */
  readonly moments: Float64Array;

  /** Volume at rest on this grid, cubic metres. */
  readonly volume: number;

  /** Cubic metres by which a grid half as fine differs from it. */
  readonly difference: number;
}
