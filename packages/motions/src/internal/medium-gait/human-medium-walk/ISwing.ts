/**
 * A foot's swing between two plants, in ratios of the walk.
 */
export interface ISwing {
  /** The ratio its foot lifts at. */
  start: number;

  /** The ratio it lands at. */
  end: number;

  /** Its length, in ratios of the walk. */
  length: number;
}
