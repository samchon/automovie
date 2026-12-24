import type { IAutoMovieStagingMeasure } from "./IAutoMovieStagingMeasure";

/**
 * The change of another measure, per second.
 *
 * Only a measure in metres or degrees has one. Any other is refused.
 */
export interface IAutoMovieStagingMeasureRate {
  /** The variant. */
  readonly type: "rate";

  /** The measure. */
  readonly of: IAutoMovieStagingMeasure;
}
