import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";

/** Posed collision shapes in model space, before world placement. */
export interface IAutoMovieModelSolidsSample {
  readonly type: "solids";
  /** Preserve model part order and the declared shape order within each part. */
  readonly solids: readonly IAutoMoviePhysicalShape[];
}
