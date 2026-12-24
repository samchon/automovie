import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";

/** One measure of a statement with what the statement wants of it. */
export interface IAskedMeasure {
  readonly reader: IMeasureReader;
  readonly bounds: IMeasureBounds;

  /** The stated tolerance, or `null` where that of the staging counts. */
  readonly tolerance: number | null;
}
