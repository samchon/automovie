import type { IAutoMovieStagingMeasure } from "../measure/IAutoMovieStagingMeasure";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingBound } from "../term/IAutoMovieStagingBound";

/** A measure lies within bounds. */
export interface IAutoMovieStagingPredicateWithin {
  /** The variant. */
  readonly type: "within";

  /** What is measured. */
  readonly measure: IAutoMovieStagingMeasure;

  /** The bounds, in the unit of the measure. */
  readonly within: IAutoMovieStagingBound;

  /**
   * How far beyond a bound still counts as within, in the unit of the measure.
   * Absent, the staging's for metres and degrees. For every other unit it is
   * required.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance?: IAutoMovieStagingNumber;
}
