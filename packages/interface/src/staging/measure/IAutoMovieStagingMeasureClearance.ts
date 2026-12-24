import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";

/**
 * Metres between the surfaces of two groups, negative by the depth where they
 * overlap.
 *
 * A group whose solids are unknown has no distance. The answer is then
 * undecided and never clear.
 */
export interface IAutoMovieStagingMeasureClearance {
  /** The variant. */
  readonly type: "clearance";

  /** One group. */
  readonly a: IAutoMovieBodySet;

  /** The other group. */
  readonly b: IAutoMovieBodySet;
}
