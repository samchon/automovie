import type { IAutoMovieStagingMeasure } from "../measure/IAutoMovieStagingMeasure";
import type { IAutoMovieStagingBound } from "../term/IAutoMovieStagingBound";

/** A measure lies within bounds. */
export interface IAutoMovieStagingPredicateWithin {
  /** The variant. */
  readonly type: "within";

  /** What is measured. */
  readonly measure: IAutoMovieStagingMeasure;

  /** The bounds, in the unit of the measure, without a tolerance. */
  readonly within: IAutoMovieStagingBound;
}
