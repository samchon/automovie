import type { IAutoMovieStagingMeasure } from "./IAutoMovieStagingMeasure";

/** The change of another measure, per second. */
export interface IAutoMovieStagingMeasureRate {
  /** The variant. */
  readonly type: "rate";

  /** The measure. */
  readonly of: IAutoMovieStagingMeasure;
}
