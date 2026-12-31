import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRelationLead } from "./IRelationLead";
import { findRootWays } from "./findRootWays";
import { frameBodies } from "./frameBodies";

/**
 * Tell whose common mass one movement carries.
 *
 * A body whose joints may move shifts its mass by itself, so it has a movement of its own.
 * A thing goes with the one body that bears it. A thing on a known way is a known force on
 * one bearer, but how several share it is unknown, so it then has a movement whose way is
 * given.
 *
 * @param leads Who leads in each active relation, before several leaders are compared.
 * @param ways Bodies whose root a base or a path states now.
 * @param open Numbers of the unknowns that may move.
 * @param carried Bodies that follow their holder without a solve.
 * @returns The bodies of each group, rising, and the groups by their first body.
 */
export function groupMasses(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  leads: readonly IRelationLead[],
  ways: ReadonlySet<number>,
  open: ReadonlySet<number>,
  carried: ReadonlySet<number>,
): readonly Int32Array[] {
  const bonds: readonly IBond[][] = staging.bodies.map((): IBond[] => []);
  for (const { relation, share } of leads) {
    const [a, b] = staging.statements[relation]!.frames.slice(0, 2).map(
      frameBodies,
    ) as [readonly number[], readonly number[]];
    for (const body of a)
      if (b.includes(body) === false)
      bonds[body]!.push({ others: b, leads: share === 1 });
    for (const body of b)
      if (a.includes(body) === false)
      bonds[body]!.push({ others: a, leads: share === 0 });
  }
  const ever: ReadonlySet<number> = findRootWays(
    staging,
    staging.statements.keys(),
  );
  const jointed: readonly boolean[] = staging.bodies.map((
    _,
    body: number,
  ): boolean => {
    for (
      let unknown: number = roots[body]! + 1;
      unknown < roots[body + 1]!;
      ++unknown
    )
      if (
      open.has(unknown)
    )
      return true;
    return false;
  });
  const known: readonly boolean[] = staging.bodies.map((
    { fixed },
    body: number,
  ): boolean =>
    fixed || open.has(roots[body]!) === false || ways.has(body) ||
    (ever.has(body) && jointed[body] === false && bonds[body]!.length > 0 && bonds[body]!.every((
      { leads: own },
    ): boolean => own)));
  const groups: Map<number, number[]> = new Map<number, number[]>();
  const groupOf: number[] = staging.bodies.map((_, body: number): number => {
    if (jointed[body] === false || known[body]) return -1;
    groups.set(body, [body]);
    return body;
  });
  const isStill = ({ others }: IBond): boolean => others.every(
    (body: number): boolean => staging.bodies[body]!.fixed,
  );
  const divided: readonly number[] = Array.from(staging.bodies.keys()).filter(
    (body: number): boolean => {
      if (known[body] === false || staging.bodies[body]!.fixed || jointed[body])
        return false;
      const bearers: ReadonlySet<number> = new Set<number>(
        bonds[body]!.flatMap(({ others }) => others.map((
          other: number,
        ): number => groupOf[other]!)).filter(
          (group: number): boolean => group >= 0,
        ),
      );
      return bearers.size > 1 || (bearers.size === 1 && bonds[body]!.some(isStill));
    },
  );
  divided.forEach(alone);
  const pending: number[] = [];
  for (let body: number = 0; body < staging.bodies.length; ++body)
    if (!known[body] && groupOf[body]! < 0) pending.push(body);
  for (let changed: boolean = true; changed && pending.length > 0;) {
    changed = false;
    let keep: number = 0;
    for (let i: number = 0; i < pending.length; ++i) {
      const body: number = pending[i]!;
      let sole: number = -2;
      let valid: boolean = true;
      const bodyBonds = bonds[body]!;
      for (let b: number = 0; b < bodyBonds.length && valid; ++b) {
        const bond = bodyBonds[b]!;
        if (bond.leads || isStill(bond)) continue;
        for (let o: number = 0; o < bond.others.length; ++o) {
          const other: number = bond.others[o]!;
          if (staging.bodies[other]!.fixed) continue;
          const group: number = groupOf[other]!;
          if (sole === -2) sole = group;
          else if (sole !== group) {
            valid = false;
            break;
          }
        }
      }
      if (valid && sole >= 0) {
        groups.get(sole)!.push(body);
        groupOf[body] = sole;
        changed = true;
      } else {
        pending[keep++] = body;
      }
    }
    pending.length = keep;
  }
  staging.bodies.forEach((_, body: number): void => {
    if (
      known[body] === false && groupOf[body]! < 0 && carried.has(body) === false
    )
      alone(body);
  });
  return Array.from(groups.values(), (group: number[]): Int32Array => Int32Array.from(group.sort((
    a: number,
    b: number,
  ): number => a - b)))
    .sort((a, b): number => a[0]! - b[0]!);

  function alone(body: number): void {
    groups.set(body, [body]);
    groupOf[body] = body;
  }
}

/** A relation as one body sees it. */
interface IBond {
  /** The bodies on the other side. Empty is the world. */
  readonly others: readonly number[];

  /** Whether the body leads. */
  readonly leads: boolean;
}
