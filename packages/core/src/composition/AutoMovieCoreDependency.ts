import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareDependencyPlan } from "../internal/dependency/prepareDependencyPlan";

/** Order the results of a composition or construction by their dependencies. */
export namespace AutoMovieCoreDependency {
  /**
   * Prepare an order for one graph of required results.
   *
   * By default the lowest declared slot runs first among ready slots. Declare a
   * prerequisite for every required ordering, including observable effects.
   * Supply only the active branch when two alternatives have different
   * dependencies. All components are checked, even before the first query.
   *
   * @param prerequisites Row i lists the zero-based slots required by result i.
   *   Supply ordinary dense arrays of data entries. Preparation copies each
   *   row. Rows may refer forward and repeat a slot. Accessors are reported
   *   without invoking them. Each consecutive run of holes gives one finding.
   * @param priority Choose "fifo" to finish earlier ready slots before
   *   newly released ones. Slots released together enter in declaration order.
   *   Each query preserves the chosen order of the complete graph.
   * @returns Reusable demand and change queries, or all invalid references in
   *   row order followed by one cycle per strongly connected component, in
   *   order of the least ordinal in each component.
   */
  export function prepare(
    prerequisites: readonly (readonly number[])[],
    priority: "declaration" | "fifo" = "declaration",
  ): IAutoMovieResult<IAutoMovieDependencyPlan, IAutoMovieDependencyError, null> {
    return prepareDependencyPlan(prerequisites, priority);
  }
}
