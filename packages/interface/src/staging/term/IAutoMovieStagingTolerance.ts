import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** The greatest errors of one statement. An absent member is the staging's. */
export interface IAutoMovieStagingTolerance {
  /**
   * Greatest error of a length or a place, metres. Stated as a share of a length of a body, one
   * staging asks the same care of a small body and of a large one.
   *
   * @exclusiveMinimum 0
   */
  readonly distance?: IAutoMovieStagingNumber;

  /**
   * Greatest error of a direction or a turn, degrees.
   *
   * @exclusiveMinimum 0
   */
  readonly angle?: IAutoMovieStagingNumber;

  /**
   * Greatest error of an instant, seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly time?: IAutoMovieStagingNumber;
}
