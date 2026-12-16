import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieDependencyError } from "./IAutoMovieDependencyError";

/**
 * Dependency order for one set of result slots.
 *
 * Each query returns a subsequence of the same order, with each reached slot
 * once. Empty requests give empty lists. Supply ordinary dense arrays of data
 * entries. A bad slot refuses the entire query. Accessors are reported
 * without invoking them. Each consecutive run of holes gives one finding.
 */
export interface IAutoMovieDependencyPlan {
  /**
   * Find the results needed for a request.
   *
   * @param roots Requested result ordinals in this plan.
   * @returns The roots and their transitive prerequisites in evaluation order,
   *   or all reference findings in request order.
   */
  select(
    roots: readonly number[],
  ): IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null>;

  /**
   * Find the results a change can reach.
   *
   * A caller may stop propagation when a recomputed result is unchanged.
   *
   * @param changed Changed result ordinals in this plan.
   * @returns The changed slots and their transitive consumers in evaluation
   *   order, or all reference findings in request order.
   */
  affected(
    changed: readonly number[],
  ): IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null>;
}
