import type { IAutoMovieVector3 } from "../geometry";

/** A posed direction and its requested angular comparison. */
export interface IAutoMovieModelDirectionSample {
  readonly type: "direction";
  /** Normalized from direction before any projection, in model coordinates. */
  readonly unit: IAutoMovieVector3;
  /**
   * Null without a target. Otherwise the unsigned angle in [0, 180], or
   * the right-handed turn from the first projection to the second in
   * [0, 360) when an oriented axis was supplied.
   *
   * @minimum 0
   * @exclusiveMaximum 360
   */
  readonly angleDegrees: number | null;
}
