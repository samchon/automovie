import type { IAutoMovieStagingPredicate } from "./IAutoMovieStagingPredicate";

/** All parts are true. */
export interface IAutoMovieStagingPredicateAll {
  /** The variant. */
  readonly type: "all";

  /**
   * The parts.
   *
   * @minItems 1
   */
  readonly of: readonly IAutoMovieStagingPredicate[];
}
