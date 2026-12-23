import type { IAutoMovieStagingPredicate } from "./IAutoMovieStagingPredicate";

/** At least one part is true. */
export interface IAutoMovieStagingPredicateAny {
  /** The variant. */
  readonly type: "any";

  /**
   * The parts.
   *
   * @minItems 1
   */
  readonly of: readonly IAutoMovieStagingPredicate[];
}
