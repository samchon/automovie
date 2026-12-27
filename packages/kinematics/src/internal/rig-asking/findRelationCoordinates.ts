import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { ICoordinateRule } from "./ICoordinateRule";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import { readTurnHold } from "./readTurnHold";
import { walkBetweenLinks } from "./walkBetweenLinks";

/**
 * Find the coordinates that move two links against each other.
 *
 * They are those of the joints between both, and then whatever ties them: what follows
 * one of them, what one of them follows, and the joints of a loop. A joint that only
 * shares a bounded sum with them is not taken in, because the range of the sum over all
 * its values says the same.
 *
 * A coordinate that follows others is no parameter. Of a sum with one value the term
 * with the widest range follows, as long as no other term follows it. So a turn that the
 * request narrows decides over one that goes around without an end.
 *
 * The answer holds whatever the state of a tie is. So one that counts from what it finds binds
 * nothing here, because it can find any pose, and one that binds for a while or one way is named
 * as not tested.
 *
 * @param ranges The range of every coordinate, narrowed by the request.
 */
export function findRelationCoordinates(
  rig: IAutoMovieResolvedRig,
  a: number,
  b: number,
  ranges: readonly IAutoMovieRigRange[],
): IRelationCoordinates {
  const { coordinatesOf, followersOf, leadersOf } = AutoMovieGeometryRigRoomOperations;
  const { couplings, coordinates } = rig;
  const counted: Set<number> = new Set(ofLinks(walkBetweenLinks(rig, a, b)));
  const loops: Map<number, IAutoMovieResolvedRig.ILoop> = new Map();
  for (let before: number = -1; before !== counted.size + loops.size; ) {
    before = counted.size + loops.size;
    for (const [index, coupling] of couplings.entries()) {
      for (const follower of followersOf(coupling))
        tie([...leadersOf(coupling, follower), follower]);
      if (coupling.type !== "loop") continue;
      const around: readonly number[] = ofLinks(
        walkBetweenLinks(rig, coupling.a.link, coupling.b.link),
      );
      if (!around.some((coordinate) => counted.has(coordinate))) continue;
      loops.set(index, coupling);
      tie(around);
    }
  }

  type IRule = Omit<ICoordinateRule, "alone">;
  const rules: IRule[] = [];
  const sums: IAutoMovieResolvedRig.ISum[] = [];
  // What can follow in one way alone goes first, and a sum chooses among the rest.
  for (const coupling of couplings)
    if (coupling.type !== "sum")
      for (const coordinate of followersOf(coupling))
        if (
        counted.has(coordinate)
      )
        rules.push({ coordinate, leaders: leadersOf(coupling, coordinate), coupling });
  for (const coupling of couplings) {
    if (
      coupling.type !== "sum" ||
      coupling.while !== undefined ||
      coupling.engaged ||
      !coordinatesOf(coupling).some((coordinate) => counted.has(coordinate))
    )
      continue;
    const rule: IRule | null = solveSum(coupling);
    if (rule === null) sums.push(coupling);
    else rules.push(rule);
  }
  const following: ReadonlySet<number> = new Set(
    rules.map(({ coordinate }) => coordinate),
  );
  const list: readonly number[] = [...counted].sort(
    (one, other) => one - other,
  );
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
    if (group.some((coordinate) => counted.has(coordinate)))
      for (
      const coordinate of
      group
    )
      counted.add(coordinate);
  }

  /** Let the term with the widest range follow the others, the first of equal ones. */
  function solveSum(coupling: IAutoMovieResolvedRig.ISum): IRule | null {
    let widest: number = -1;
    for (const coordinate of followersOf(coupling)) {
      if (
        rules.some((rule) => rule.coordinate === coordinate) ||
        leadersOf(coupling, coordinate).some((
        other,
      ) => follows(other, coordinate))
      )
        continue;
      if (widest === -1 || width(coordinate) > width(widest))
        widest = coordinate;
    }
    return widest === -1
      ? null
      : { coordinate: widest, leaders: leadersOf(coupling, widest), coupling };
  }

  function width(coordinate: number): number {
    return ranges[coordinate]!.most - ranges[coordinate]!.least;
  }

  function follows(coordinate: number, leader: number): boolean {
    const rule: IRule | undefined = rules.find(
      (one) => one.coordinate === coordinate,
    );
    return rule !== undefined &&
      rule.leaders.some((one) => one === leader || follows(one, leader));
  }

  /** Every rule behind those whose values it reads. No rule reads itself. */
  function order(): readonly ICoordinateRule[] {
    const known: Set<number> = new Set(
      list.filter((coordinate) => !following.has(coordinate)),
    );
    const ordered: ICoordinateRule[] = [];
    while (ordered.length < rules.length)
      for (const rule of rules) {
        if (
          known.has(rule.coordinate) ||
          !rule.leaders.every((leader) => known.has(leader))
        )
          continue;
        ordered.push({
          ...rule,
          alone: rule.leaders.length === 1 && !following.has(rule.leaders[0]!),
        });
        known.add(rule.coordinate);
      }
    return ordered;
  }

  /** Whether a coupling leaves a coordinate fewer values than its range. One that takes what it finds does not. */
  function binds(
    coupling: IAutoMovieResolvedRig.ICoupling,
    coordinate: number,
  ): boolean {
    if (coupling.type === "loop")
      return ofLinks(walkBetweenLinks(rig, coupling.a.link, coupling.b.link)).includes(coordinate);
    return coupling.type !== "latch" &&
      !coupling.engaged &&
      tiedBy(coupling).includes(coordinate);
  }

  /** The coordinates that a law ties, whether or not it always binds. */
  function tiedBy(
    coupling: Exclude<
      IAutoMovieResolvedRig.ICoupling,
      IAutoMovieResolvedRig.ILoop | IAutoMovieResolvedRig.ILatch
    >,
  ): readonly number[] {
    if (coupling.type === "sum") return coordinatesOf(coupling);
    return coupling.type === "swing"
      ? [coupling.ball, coupling.ball + 1, coupling.follower]
      : [coupling.leader, coupling.follower];
  }

  /**
   * Name what bounds these coordinates together with ones that are not taken in, more
   * than once, or by a law that a box of independent ranges does not hold.
   */
  function findUntold(): string | null {
    for (const [index, coupling] of couplings.entries())
      if (
        coupling.type !== "loop" &&
        coupling.type !== "latch" &&
        !coupling.engaged &&
        // The bounds of a sum hold as well while it goes one way.
        (coupling.while !== undefined ||
          (coupling.oneWay &&
          coupling.type !== "sum")) &&
        tiedBy(coupling).some((coordinate) => counted.has(coordinate))
      )
        return `what "${rig.rig.couplings![index]!.id}" binds for a while or one way`;
    const outside: number[] = [
      ...sums.flatMap((sum) => coordinatesOf(sum)),
      ...list.flatMap((coordinate) => coordinates[coordinate]!.by?.coordinate ?? []),
    ].filter((coordinate) => !counted.has(coordinate));
    const twice: number | undefined = outside.find((coordinate, index) =>
      outside.indexOf(coordinate) !== index || coordinates[coordinate]!.by !== null || couplings.some((
        coupling,
      ) => !(coupling.type === "sum" && sums.includes(coupling)) && binds(coupling, coordinate)));
    if (twice !== undefined)
      return `the value of "${coordinates[twice]!.of}", which binds them in more than one way`;
    for (const coordinate of list) {
      const { of, link, motion } = coordinates[coordinate]!;
      if (motion !== "twist") continue;
      const ball: IAutoMovieRigJointMotion = rig.rig.joints![rig.links[link]!.joint]!.motion;
      if (ball.type === "ball" && ball.twistBySwing !== undefined)
        return `the range of the twist of "${of}" at each swing`;
    }
    for (const [index, { hold }] of loops)
      if (readTurnHold(hold) === null)
        return `the turns that "${rig.rig.couplings![index]!.id}" holds, two of them in ranges or away from 0 while another one is free`;
    return null;
  }
}
