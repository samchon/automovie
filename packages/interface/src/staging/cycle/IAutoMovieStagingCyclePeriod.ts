import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/**
 * Seconds of one pass.
 *
 * Bounds never give way. A preferred period does, and the report states by how
 * much.
 */
export interface IAutoMovieStagingCyclePeriod {
  /**
   * Least seconds. Absent, the least time that the limits allow.
   *
   * @exclusiveMinimum 0
   */
  readonly least?: IAutoMovieStagingNumber;

  /**
   * Greatest seconds. Absent, no upper bound.
   *
   * @exclusiveMinimum 0
   */
  readonly most?: IAutoMovieStagingNumber;

  /** Seconds wanted within the bounds, which may change from pass to pass. */
  readonly prefers?: IAutoMovieStagingScalar;
}
