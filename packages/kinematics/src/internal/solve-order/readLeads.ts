import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRelationLead } from "./IRelationLead";
import { frameBodies } from "./frameBodies";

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
  const distances: number[] = staging.bodies.map((body): number => (body.fixed
    ? 0
    : NOWHERE));
  const reach = (side: readonly number[]): number => Math.max(
    0,
    ...side.map((body: number): number => distances[body]!),
  );
  // Every round settles the bodies one step farther out, so it ends with the last body.
  for (let step: number = 0, changed: boolean = true; changed; ++step) {
    changed = false;
    for (const { a, b } of sides)
      for (const [near, far] of [[a, b], [b, a]] as const)
        if (reach(near) === step)
          for (const body of far)
            if (distances[body] === NOWHERE) distances[body] = step + 1;
    changed =
      distances.some((distance: number): boolean => distance === step + 1);
  }
  return sides.map(({ relation, a, b }): IRelationLead => {
    const { statement } = staging.statements[relation]!;
    if (a.length === 1 && b.length === 1 && a[0] === b[0])
      return { relation, rule: 5, share: null };
    if (statement.type === "relation" && statement.lead !== undefined)
      return { relation, rule: 1, share: statement.lead };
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
