import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentLeg } from "./IAutoMovieGarmentLeg";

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
  /** The legs at `from` and at `to`, both from the edge to the tip. Absent: straight. */
  readonly legs?: readonly [IAutoMovieGarmentLeg, IAutoMovieGarmentLeg];
}
