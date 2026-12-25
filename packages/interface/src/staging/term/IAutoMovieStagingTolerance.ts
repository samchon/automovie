import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieTolerance } from "./IAutoMovieTolerance";

/** The greatest errors of one statement. An absent member is the staging's. */
export interface IAutoMovieStagingTolerance
  extends Partial<Omit<IAutoMovieTolerance, "distance">> {
  /**
   * Greatest error of a length or a place, metres. Stated as a share of a length of a body, one
   * staging asks the same care of a small body and of a large one.
   *
   * @exclusiveMinimum 0
   */
  readonly distance?: IAutoMovieStagingNumber;
}
