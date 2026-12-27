import type { IAutoMovieStagingPredicate } from "./IAutoMovieStagingPredicate";

/**
 * A predicate whose statement and moment references resolve in an enclosing scope.
 *
 * Each enclosing group (unless transparent), cycle pass or choice group counts as one
 * scope. Nested wrappers add their `up` counts. Exceeding the enclosing scope depth
 * reports a missing reference.
 */
export interface IAutoMovieStagingPredicateOuter {
  /** The variant. */
  readonly type: "outer";

  /**
   * Number of enclosing scopes to leave before resolving `of`. Absent, 1.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly up?: number;

  /** The predicate resolved in that enclosing scope. */
  readonly of: IAutoMovieStagingPredicate;
}
