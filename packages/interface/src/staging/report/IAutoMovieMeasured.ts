import type { AutoMovieStagingUnit } from "../term/AutoMovieStagingUnit";
import type { IAutoMovieMeasuredKnown } from "./IAutoMovieMeasuredKnown";
import type { IAutoMovieMeasuredUnknown } from "./IAutoMovieMeasuredUnknown";

/** The values that a measure has over an interval. */
export interface IAutoMovieMeasured {
  /** Unit of its numbers. */
  readonly unit: AutoMovieStagingUnit;

  /** They cover the interval in order and without a gap. */
  readonly spans: readonly (IAutoMovieMeasuredKnown | IAutoMovieMeasuredUnknown)[];
}
