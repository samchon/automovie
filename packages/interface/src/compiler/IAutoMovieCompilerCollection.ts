import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "..";

/**
 * Build independent declarations from a stated count. The compiler calls
 * `build` once per index in ascending order, starting at zero. The returned
 * array preserves that order.
 *
 * The count must be a nonnegative integer within the inclusive bounds.
 * A rejected count gives a finding and an empty array without calling
 * `build`. Zero within the bounds succeeds with an empty array.
 *
 * Use a repeat instead when members share joints, sites or other references.
 */
export interface IAutoMovieCompilerCollection {
  <T>(
    count: number,
    least: number,
    most: number,
    build: (index: number) => T,
  ): IAutoMovieResult<readonly T[], IAutoMovieCompilerFinding>;
}
