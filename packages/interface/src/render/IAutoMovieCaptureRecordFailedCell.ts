import type { IAutoMovieCaptureRecord } from "./IAutoMovieCaptureRecord";

/** A planned cell that did not draw. */
export interface IAutoMovieCaptureRecordFailedCell
  extends IAutoMovieCaptureRecord.IObservedCellAddress {
  /** The cell failed to draw. */
  readonly success: false;
}
