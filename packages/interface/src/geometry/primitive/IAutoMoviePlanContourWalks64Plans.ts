import type { AutoMovieVector3Tuple } from "./AutoMovieVector3Tuple";
import type { IAutoMoviePlanContourWalks64Ring } from "../loft/IAutoMoviePlanContourWalks64Ring";

/**
 * Two-phase slit walks. Finish preparation and shared ring refinement before
 * resolving any walk. The caller owns the prepared walks and their point
 * objects. The closures borrow their index and the source-owner callbacks.
 */
export interface IAutoMoviePlanContourWalks64Plans<
  R extends IAutoMoviePlanContourWalks64Ring,
> {
  /**
   * Prepare a walk for two or more caller-admitted ring indices in order.
   * Return the new walk and its key for the caller's index. A selection with
   * fewer than two rings or a previously indexed walk returns undefined.
   * Insertion callbacks can mutate shared knots before an exception propagates.
   */
  prepare: (
    rings: R[],
    selection: number[],
  ) => [key: string, points: AutoMovieVector3Tuple[]] | undefined;

  /**
   * Resolve a nonempty selection. A singleton borrows its point array. A branch
   * allocates a walk that includes later source knots. Missing preparation and
   * missing source identities throw. The first call closes preparation even
   * when it fails.
   */
  resolve: (rings: R[], selection: number[]) => AutoMovieVector3Tuple[];
}
