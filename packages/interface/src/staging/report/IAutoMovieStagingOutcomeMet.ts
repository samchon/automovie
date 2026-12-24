import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** Reached within the tolerance. */
export interface IAutoMovieStagingOutcomeMet {
  /** The variant. */
  readonly type: "met";

  /** What still differs. */
  readonly remains: IAutoMovieQuantity;

  /**
   * How it is known between the moments that were solved: by a bound over the
   * whole interval, or by samples alone.
   */
  readonly by: "proof" | "samples";
}
