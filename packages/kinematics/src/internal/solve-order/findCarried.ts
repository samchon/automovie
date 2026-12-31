import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { holdOf } from "./holdOf";

/**
 * Find the bodies whose place is that of their holder times a fixed transform.
 *
 * One relation gives such a body its whole place and leaves no direction open. The body
 * has no joint that may move, and no base states its root.
 *
 * @param leaders The relation that leads each body whole, by `wholeLeaders`.
 * @param open Numbers of the unknowns that may move.
 * @param kept Relations that may not carry, and those of bodies with a base for their root.
 * @reference [hpp-constraints](https://github.com/humanoid-path-planner/hpp-constraints): explicit relative-pose reduction for carried bodies.
 */
export function findCarried(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  leaders: Int32Array,
  open: ReadonlySet<number>,
  kept: { readonly rows: Int32Array; readonly based: ReadonlySet<number> },
): { readonly carried: readonly IAutoMovieResolvedOrder.ICarried[]; readonly holders: readonly (IBodyHolder | null)[] } {
  const keptRows: ReadonlySet<number> | null = kept.rows.length > 4
    ? new Set(kept.rows)
    : null;
  const holders: readonly (IBodyHolder | null)[] = staging.bodies.map((
    _,
    body: number,
  ): IBodyHolder | null => {
    const relation: number = leaders[body]!;
    if (
      relation < 0 ||
      (keptRows !== null ? keptRows.has(relation) : kept.rows.includes(relation)) ||
      kept.based.has(body) ||
      open.has(roots[body]!) === false
    )
      return null;
    for (
      let unknown: number = roots[body]! + 1;
      unknown < roots[body + 1]!;
      ++unknown
    )
      if (
      open.has(unknown)
    )
      return null;
    return holdOf(staging.statements[relation]!, body);
  });
  const depths = new Int32Array(holders.length);
  const depth = (body: number): number => {
    const cached: number = depths[body]!;
    if (cached > 0) return cached;
    const held = holders[body];
    if (held === null || held === undefined) return 0;
    const steps: number = held.holder >= 0 && holders[held.holder]
      ? 1 + depth(held.holder)
      : 1;
    depths[body] = steps;
    return steps;
  };
  const carried: readonly IAutoMovieResolvedOrder.ICarried[] = holders
    .flatMap((held, body: number) => (held === null ? [] : [{ body, statement: leaders[body]!, steps: depth(body) }]))
    .sort((a, b): number => a.steps - b.steps || a.body - b.body)
    .map(({ body, statement }) => ({ body, statement }));
  return { carried, holders };
}
