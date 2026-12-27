import type { IAutoMoviePartClearanceBasis } from "./IAutoMoviePartClearanceBasis";

/** Proof that all checked pairs maintain at least the requested minimum gap across the interval. */
export interface IAutoMoviePartClear extends IAutoMoviePartClearanceBasis {
  readonly type: "clear";

  /** Proven separation lower bound in metres over the entire interval, at least the requested gap. */
  readonly minimumLowerBound: number;
}
