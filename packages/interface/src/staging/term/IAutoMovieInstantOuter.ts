import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/**
 * An instant reference resolved in an enclosing scope rather than the innermost one.
 *
 * Each enclosing group (unless transparent), cycle pass or choice group counts as one
 * scope. Nested wrappers add their `up` counts. Exceeding the enclosing scope depth
 * reports a missing reference.
 */
export interface IAutoMovieInstantOuter {
  /** The variant. */
  readonly type: "outer";

  /**
   * Number of enclosing scopes to leave before resolving `of`. Absent, 1.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly up?: number;

  /** The instant reference resolved in that enclosing scope. */
  readonly of: IAutoMovieInstantReference;
}
