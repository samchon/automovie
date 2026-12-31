import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMoviePlanContourWalks64Ring } from "./IAutoMoviePlanContourWalks64Ring";

/**
 * Two-phase slit walks. Finish preparation and shared ring refinement before
 * resolving any walk. The plan keeps the prepared walks by the ids of their
 * rings in order. It borrows the point objects and the source-owner callbacks.
 */
export interface IAutoMoviePlanContourWalks64Plans<
  R extends IAutoMoviePlanContourWalks64Ring,
> {
  /**
   * Prepare a walk for two or more caller-admitted ring indices in order.
   * A selection of fewer than two rings needs no walk, and one that is already
   * prepared keeps its first. Insertion callbacks can mutate shared knots before
   * an exception propagates.
   */
  prepare: (rings: R[], selection: number[]) => void;

  /**
   * Resolve a nonempty selection. A singleton borrows its point array. A branch
   * walk includes later source knots and is expanded once, so later calls return
   * the same array. Leave every returned array unchanged. Missing preparation and
   * missing source identities throw. The first call for a singleton or a prepared
   * selection closes preparation, even when it fails.
   */
  resolve: (rings: R[], selection: number[]) => AutoMovieVector3Tuple[];
}
