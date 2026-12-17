import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";

/** A wedge cut out of the panel between two legs that are sewn together. */
export interface IAutoMovieGarmentDart {
  /** @minLength 1 */
  readonly edge: string;
  /**
   * First leg at this fraction of the edge length.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly from: number;
  /**
   * Second leg, strictly after the first.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly to: number;
  /** Interior tip in panel metres. */
  readonly apex: IAutoMovieVector2;
}
