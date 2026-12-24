import type { IAutoMovieResolvedRig, IAutoMovieRigJointMotion, IAutoMovieRigRange } from "@automovie/interface";

import type { ICoordinateRule } from "./ICoordinateRule";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import { readTurnHold } from "./readTurnHold";
import { walkBetweenLinks } from "./walkBetweenLinks";

/**
 * Find the coordinates that move two links against each other.
 *
 * They are those of the joints between both, and then whatever ties them: the leader
 * and the followers of a table, the terms of a sum with one value, and the joints of a
 * loop. A joint that only shares a bounded sum with them is not taken in, because the
 * range of the sum over all its values says the same.
 *
 * A coordinate that follows others is no parameter. Of a sum with one value the term
 * with the widest range follows, as long as no other term follows it. So a turn that the
 * request narrows decides over one that goes around without an end.
 *
 * @param ranges The range of every coordinate, narrowed by the request.
 */
export function findRelationCoordinates(rig: IAutoMovieResolvedRig, a: number, b: number, ranges: readonly IAutoMovieRigRange[]): IRelationCoordinates {
  const { couplings, coordinates } = rig;
  const counted: Set<number> = new Set(ofLinks(walkBetweenLinks(rig, a, b)));
  const loops: Map<number, IAutoMovieResolvedRig.ILoop> = new Map();
  for (let before: number = -1; before !== counted.size + loops.size; ) {
    before = counted.size + loops.size;
    for (const [index, coupling] of couplings.entries()) {
      if (coupling.type === "table") tie([coupling.leader, coupling.follower]);
      if (coupling.type === "sum" && coupling.least === coupling.most) tie([...coupling.coordinates]);
      if (coupling.type !== "loop") continue;
      const around: readonly number[] = ofLinks(walkBetweenLinks(rig, coupling.a.link, coupling.b.link));
      if (!around.some((coordinate) => counted.has(coordinate))) continue;
      loops.set(index, coupling);
      tie(around);
    }
  }

  const rules: ICoordinateRule[] = [];
  const sums: IAutoMovieResolvedRig.ISum[] = [];
  for (const coupling of couplings)
    if (coupling.type === "table" && counted.has(coupling.leader))
      rules.push({ coordinate: coupling.follower, leaders: [coupling.leader], factors: [], constant: 0, rows: coupling.rows });
  for (const coupling of couplings) {
    if (coupling.type !== "sum" || !coupling.coordinates.some((coordinate) => counted.has(coordinate))) continue;
    const rule: ICoordinateRule | null = coupling.least === coupling.most ? solveSum(coupling) : null;
    if (rule === null) sums.push(coupling);
    else rules.push(rule);
  }
  const following: ReadonlySet<number> = new Set(rules.map(({ coordinate }) => coordinate));
  const list: readonly number[] = [...counted].sort((one, other) => one - other);
  return {
    counted: list,
    free: list.filter((coordinate) => !following.has(coordinate)),
    rules: order(),
    sums,
    loops: [...loops].map(([index, loop]) => ({ index, loop })),
    untold: findUntold(),
  };

  function ofLinks(links: readonly number[]): readonly number[] {
    return links.flatMap((link) => {
      const { first, count } = rig.links[link]!;
      return Array.from({ length: count }, (_, index) => first + index);
    });
  }

  /** Take in all of some coordinates that belong together when one of them counts. */
  function tie(group: readonly number[]): void {
    if (group.some((coordinate) => counted.has(coordinate))) for (const coordinate of group) counted.add(coordinate);
  }

  /** Let the term with the widest range follow the others, the first of equal ones. */
  function solveSum({ coordinates: terms, factors, least }: IAutoMovieResolvedRig.ISum): ICoordinateRule | null {
    let widest: number = -1;
    for (const [term, coordinate] of terms.entries()) {
      if (rules.some((rule) => rule.coordinate === coordinate) || [...terms].some((other) => other !== coordinate && follows(other, coordinate))) continue;
      if (widest === -1 || width(coordinate) > width(terms[widest]!)) widest = term;
    }
    if (widest === -1) return null;
    const others: readonly number[] = [...terms.keys()].filter((term) => term !== widest);
    return {
      coordinate: terms[widest]!,
      leaders: others.map((term) => terms[term]!),
      factors: others.map((term) => -factors[term]! / factors[widest]!),
      constant: least / factors[widest]!,
      rows: null,
    };
  }

  function width(coordinate: number): number {
    return ranges[coordinate]!.most - ranges[coordinate]!.least;
  }

  function follows(coordinate: number, leader: number): boolean {
    const rule: ICoordinateRule | undefined = rules.find((one) => one.coordinate === coordinate);
    return rule !== undefined && rule.leaders.some((one) => one === leader || follows(one, leader));
  }

  /** Every rule behind those whose values it reads. No rule reads itself. */
  function order(): readonly ICoordinateRule[] {
    const known: Set<number> = new Set(list.filter((coordinate) => !following.has(coordinate)));
    const ordered: ICoordinateRule[] = [];
    while (ordered.length < rules.length)
      for (const rule of rules) {
        if (known.has(rule.coordinate) || !rule.leaders.every((leader) => known.has(leader))) continue;
        ordered.push(rule);
        known.add(rule.coordinate);
      }
    return ordered;
  }

  /** Whether a coupling leaves a coordinate fewer values than its range. A latch does not. */
  function binds(coupling: IAutoMovieResolvedRig.ICoupling, coordinate: number): boolean {
    if (coupling.type === "sum") return coupling.coordinates.includes(coordinate);
    if (coupling.type === "table") return coupling.leader === coordinate || coupling.follower === coordinate;
    return coupling.type === "loop" && ofLinks(walkBetweenLinks(rig, coupling.a.link, coupling.b.link)).includes(coordinate);
  }

  /**
   * Name what bounds these coordinates together with ones that are not taken in, more
   * than once, or in a way that nothing reads yet.
   */
  function findUntold(): string | null {
    const outside: number[] = [
      ...sums.flatMap(({ coordinates: terms }) => [...terms]),
      ...list.flatMap((coordinate) => coordinates[coordinate]!.by?.coordinate ?? []),
    ].filter((coordinate) => !counted.has(coordinate));
    const twice: number | undefined = outside.find((coordinate, index) =>
      outside.indexOf(coordinate) !== index || coordinates[coordinate]!.by !== null || couplings.some((coupling) => !(coupling.type === "sum" && sums.includes(coupling)) && binds(coupling, coordinate)));
    if (twice !== undefined) return `the value of "${coordinates[twice]!.of}", which binds them in more than one way`;
    for (const coordinate of list) {
      const { of, link, motion } = coordinates[coordinate]!;
      if (motion !== "twist") continue;
      const ball: IAutoMovieRigJointMotion = rig.rig.joints![rig.links[link]!.joint]!.motion;
      if (ball.type === "ball" && ball.twistBySwing !== undefined) return `the range of the twist of "${of}" at each swing`;
    }
    for (const [index, { hold }] of loops)
      if (readTurnHold(hold) === null) return `the turns that "${rig.rig.couplings![index]!.id}" holds, two of them in ranges or away from 0 while another one is free`;
    return null;
  }
}
