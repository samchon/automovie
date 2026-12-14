import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A weighted sum of the rates `us` times the step `h`.
 */
export interface IDormandPrinceSum {
  (
    us: readonly (IAutoMovieVector3 | undefined)[],
    h: number,
  ): IAutoMovieVector3 | undefined;
}
