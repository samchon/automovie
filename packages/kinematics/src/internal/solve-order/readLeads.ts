import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRelationLead } from "./IRelationLead";
import { frameBodies } from "./frameBodies";
import { holdOf } from "./holdOf";
import { holdsRootWhole } from "./holdsRootWhole";

/** What stands on nothing that bears. */
const NOWHERE: number = Infinity;

/**
 * Tell for each of some relations who leads in it, before several leaders of one body
 * are compared.
 *
 * A stated lead counts first. Then what is fixed leads, then a body whose root has a
 * way of its own, then the one that is nearer to what bears both.
 *
 * @param relations Numbers of all relations that hold together.
 * @param ways Bodies whose root has a way of its own meanwhile.
 */
export function readLeads(
  staging: IAutoMovieResolvedStaging,
  relations: Iterable<number>,
  ways: ReadonlySet<number>,
): readonly IRelationLead[] {
  const sides = Array.from(relations, (relation: number) => ({
    relation,
    a: frameBodies(staging.statements[relation]!.frames[0]!),
    b: frameBodies(staging.statements[relation]!.frames[1]!),
  }));
  const isFixed = (side: readonly number[]): boolean => side.every(
    (body: number): boolean => staging.bodies[body]!.fixed,
  );
  const hasWay = (side: readonly number[]): boolean => side.length > 0 &&
    side.every((
    body: number,
  ): boolean => ways.has(body));
  const hasNoWay = (side: readonly number[]): boolean => side.every(
    (body: number): boolean => ways.has(body) === false,
  );
  const hasWholeFrame: Set<number> = new Set();
  for (const { relation, a, b } of sides) {
    if (a.length === 1 && b.length === 1 && a[0] === b[0]) continue;
    const resolved = staging.statements[relation]!;
    for (const side of [a, b]) {
      if (side.length !== 1) continue;
      const body: number = side[0]!;
      if (
        !staging.bodies[body]!.fixed &&
        holdsRootWhole(staging, resolved, body)
      )
        hasWholeFrame.add(body);
    }
  }
  const distances: number[] = staging.bodies.map((body): number => (body.fixed
    ? 0
    : NOWHERE));
  const reach = (side: readonly number[]): number => Math.max(
    0,
    ...side.map((body: number): number => distances[body]!),
  );
  // Propagate shortest distances from fixed bodies. When a body has a 6-DOF whole-root hold,
  // defer partial (surface or open-direction) edges into it so a partial contact on a fixed
  // support never ties a 6-DOF bearer's distance and masks its lead; fall back to all edges
  // only for bodies still unreachable via whole-frame holds.
  const propagate = (
    strict: boolean,
    settled: readonly boolean[] | null,
  ): void => {
    for (let changed: boolean = true; changed; ) {
      changed = false;
      for (const { relation, a, b } of sides) {
        const resolved = staging.statements[relation]!;
        for (const [near, far] of [
          [a, b],
          [b, a],
        ] as const) {
          const next: number = reach(near) + 1;
          if (next === NOWHERE) continue;
          for (const body of far) {
            if (settled !== null && settled[body]) continue;
            if (distances[body]! <= next) continue;
            if (
              strict &&
              hasWholeFrame.has(body) &&
              holdOf(resolved, body) === null
            )
              continue;
            distances[body] = next;
            changed = true;
          }
        }
      }
    }
  };
  propagate(true, null);
  if (hasWholeFrame.size > 0 && distances.includes(NOWHERE))
    propagate(
      false,
      distances.map((distance: number): boolean => distance !== NOWHERE),
    );
  return sides.map(({ relation, a, b }): IRelationLead => {
    const { statement } = staging.statements[relation]!;
    if (a.length === 1 && b.length === 1 && a[0] === b[0])
      return { relation, rule: 5, share: null };
    const lead = statement.type === "relation" ? statement.lead : undefined;
    if (lead !== undefined) return { relation, rule: 1, share: lead };
    if (isFixed(a) !== isFixed(b))
      return { relation, rule: 2, share: isFixed(a) ? 1 : 0 };
    if (isFixed(a)) return { relation, rule: 5, share: null };
    if (hasWay(a) && hasNoWay(b)) return { relation, rule: 3, share: 1 };
    if (hasWay(b) && hasNoWay(a)) return { relation, rule: 3, share: 0 };
    if (hasWay(a) && hasWay(b)) return { relation, rule: 5, share: null };
    const [first, second] = [reach(a), reach(b)];
    return first === second
      ? { relation, rule: 5, share: null }
      : { relation, rule: 4, share: first < second ? 1 : 0 };
  });
}
