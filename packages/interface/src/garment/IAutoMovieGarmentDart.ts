import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";

/** Fold the interval into the panel, retaining its material. */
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
