import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";

/** One side of a dart, which is sewn to the other side. */
export interface IAutoMovieGarmentLeg {
  /**
   * Polyline in panel metres including both ends.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieVector2[];

  /** True when the inner points only sample a curve, as on a stitch run. */
  readonly sampled?: boolean;
}
