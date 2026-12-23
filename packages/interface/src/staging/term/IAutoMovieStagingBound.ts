import type { IAutoMovieStagingScalar } from "./IAutoMovieStagingScalar";

/**
 * The values a measure may take, in the unit of the measure.
 *
 * Equal bounds ask for one value. At least one bound is given.
 */
export interface IAutoMovieStagingBound {
  /** Least value. Absent, no lower bound. */
  readonly least?: IAutoMovieStagingScalar;

  /** Greatest value. Absent, no upper bound. */
  readonly most?: IAutoMovieStagingScalar;
}
