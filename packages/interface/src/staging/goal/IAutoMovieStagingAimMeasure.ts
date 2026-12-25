import type { IAutoMovieStagingMeasure } from "../measure/IAutoMovieStagingMeasure";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingBound } from "../term/IAutoMovieStagingBound";

/** A measured number within bounds. */
export interface IAutoMovieStagingAimMeasure {
  /** The variant. */
  readonly type: "measure";

  /** What is measured. */
  readonly measure: IAutoMovieStagingMeasure;

  /** The values wanted, in the unit of the measure. */
  readonly within: IAutoMovieStagingBound;

  /**
   * Greatest error, in the unit of the measure. Absent, the staging's for
   * metres and degrees. For every other unit it is required.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance?: IAutoMovieStagingNumber;
}
