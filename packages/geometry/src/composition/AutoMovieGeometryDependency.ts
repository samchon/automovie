import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { labelDependencyCycles } from "../internal/dependency/labelDependencyCycles";
import { prepareDependencyPlan } from "../internal/dependency/prepareDependencyPlan";
import { labelDisjointSet } from "../internal/disjoint-set/labelDisjointSet";

/** Order the results of a composition or construction by their dependencies. */
export namespace AutoMovieGeometryDependency {
  /**
   * Capture a tree of plain measurement records, arrays and scalar values.
   * Preserve each unchanged branch of a prior capture, including the distinction
   * between missing fields and explicit undefined. Keep live readers, cyclic
   * references, class instances and effects outside this data boundary.
   *
   * @param input Admitted data with enumerable string keys.
   * @param prior The last immutable capture for this consumer.
   * @returns An immutable snapshot detached from the caller's mutable records.
   */
  export function capture<T>(input: T, prior?: Readonly<T>): Readonly<T> {
    return captureValue(input, prior) as Readonly<T>;
  }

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

  /**
   * Find the results that wait for each other and must be solved together.
   *
   * @param prerequisites Row i lists the slots required by result i, each
   *   below the number of rows. `prepare` refuses the same rows when a cycle
   *   remains.
   * @returns The least slot of each slot's cycle: its strongly connected
   *   component. A slot in no cycle is its own.
   */
  export function couple(
    prerequisites: readonly (readonly number[])[],
  ): readonly number[] {
    const consumers: number[][] = prerequisites.map((): number[] => []);
    for (const [slot, row] of prerequisites.entries())
      for (const required of row) consumers[required]!.push(slot);
    const labels: ReadonlyMap<number, number> = labelDependencyCycles(
      prerequisites,
      consumers,
    );
    return prerequisites.map((_: readonly number[], slot: number): number =>
      labels.get(slot)!);
  }

  /**
   * Group the slots that links hold together, directly or through others.
   *
   * @param size The number of slots.
   * @param links The two ends of each link, as slots below `size`. Their order
   *   and direction have no effect, and a link may repeat.
   * @returns The least slot of each slot's group. A slot in no link is its own
   *   group.
   */
  export function group(
    size: number,
    links: Iterable<readonly [number, number]>,
  ): readonly number[] {
    return labelDisjointSet(size, links);
  }

  function captureValue(input: unknown, prior: unknown): unknown {
    if (typeof input !== "object" || input === null) return input;
    const array: boolean = Array.isArray(input);
    if (!array && Object.getPrototypeOf(input) !== Object.prototype)
      throw new TypeError("Expected plain dependency inputs");
    const before = typeof prior === "object" && prior !== null && Object.isFrozen(prior) &&
      Array.isArray(prior) === array ? prior : undefined;
    const keys: string[] = Object.keys(input);
    let same: boolean = before !== undefined && keys.length === Object.keys(before).length &&
      (!array || (input as unknown[]).length === (before as unknown[]).length);
    const next: object = array ? new Array((input as unknown[]).length) : {};
    for (const key of keys) {
      const old: unknown = before === undefined
        ? undefined
        : Reflect.get(before, key);
      const value: unknown = captureValue(Reflect.get(input, key), old);
      if (same && (!Object.hasOwn(before!, key) ||
        !Object.is(old, value)))
        same = false;
      if (key === "__proto__")
        Object.defineProperty(next, key, { value, enumerable: true });
      else Reflect.set(next, key, value);
    }
    return same ? before : Object.freeze(next);
  }
}
