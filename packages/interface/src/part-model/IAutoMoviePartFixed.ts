import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/** Permanent rigid connection aligning two ports with zero relative motion. */
export interface IAutoMoviePartFixed {
  readonly type: "fixed";

  /** Supporting port reference on the source occurrence. */
  readonly from: IAutoMoviePartRef;

  /** Base port reference on the target occurrence. */
  readonly to: IAutoMoviePartRef;
}
