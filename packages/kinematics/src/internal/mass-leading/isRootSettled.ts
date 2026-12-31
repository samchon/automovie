import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

function placingGoalsOf(staging: ITimed["staging"]): ReadonlyMap<number, readonly number[]> {
  const map = new Map<number, number[]>();
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const one = staging.statements[number]!;
    const { statement, frames } = one;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    const own = frames[1];
    if (
      own?.type !== "fixed" ||
      own.link !== 0 ||
      ownersOfFrame(frames[0]!).includes(own.body)
    )
      continue;
    const { hold } = statement.aim;
    if (
      !(["x", "y", "z"] as const).every(
        (name) => (hold?.[name]?.type ?? "held") === "held",
      )
    )
      continue;
    let list = map.get(own.body);
    if (list === undefined) {
      list = [];
      map.set(own.body, list);
    }
    list.push(number);
  }
  return map;
}

/**
 * Tell whether goals settle the whole way of a borne root, so that no mass has to find it.
 *
 * The way goes through the poses of these goals. That is so where the root has a stated place at
 * both ends of the time and at each second at which its contacts change, by its start or by a goal that
 * holds it along all three axes. A mass would only lead that place, so its attitude does not matter here.
 *
 * Between two such places the same contacts bear the body, so whether they do is known for each of them by
 * itself. That is judged on the finished movement, and a body that tips over is led by its mass after all. A
 * flight and partners that hold each other need the way of the mass, and behind the last goal nothing is stated.
 *
 * @param interval A time in which nothing else gives the root its place.
 */
export function isRootSettled(
  timed: Pick<ITimed, "staging" | "schedule" | "holders">,
  body: number,
  interval: IAutoMovieMotionInterval,
): boolean {
  return prepareRootSettlement(timed)(body, interval);
}

/** Index goals, bearing phases and incident relations for one root plan. */
export function prepareRootSettlement(
  { staging, schedule, holders }: Pick<ITimed, "staging" | "schedule" | "holders">,
) {
  const { seconds, phases } = schedule;
  const candidates = placingGoalsOf(staging);
  const goals = new Map<number, IAutoMovieMotionInterval[]>();
  let borne: Map<number, Set<number>> | undefined;
  const owners = new Map<number, readonly number[]>();
  const contacts = new Map<number, Map<number, number[]>>();
  const touching = (phase: number, body: number): readonly number[] => {
    let byBody = contacts.get(phase);
    if (!byBody) {
      byBody = new Map();
      for (const relation of phases[phase]!.relations) {
        let members = owners.get(relation);
        if (!members) {
          members = [...new Set(staging.statements[relation]!.frames.slice(0, 2).flatMap(ownersOfFrame))];
          owners.set(relation, members);
        }
        for (const member of members) {
          const list = byBody.get(member);
          if (list) list.push(relation);
          else byBody.set(member, [relation]);
        }
      }
      contacts.set(phase, byBody);
    }
    return byBody.get(body) ?? [];
  };

  const settled = (body: number, { start, end }: IAutoMovieMotionInterval): boolean => {
    let placed = goals.get(body);
    if (placed === undefined) {
      placed = (candidates.get(body) ?? []).map((number) =>
        statementInterval(staging, seconds, number),
      );
      goals.set(body, placed);
    }
    if (placed.length === 0) return false;
    const own = staging.bodies[body]!;
    const isPlaced = (second: number): boolean =>
      placed.some((one) => one.start <= second && second <= one.end);
    if (!isPlaced(end) || (!isPlaced(start) && !(own.start !== null && seconds[own.from] === start)))
      return false;
    if (!borne) {
      borne = new Map();
      for (const held of holders) {
        if (!held.relations.length) continue;
        const phases = borne.get(held.body);
        if (phases) phases.add(held.phase);
        else borne.set(held.body, new Set([held.phase]));
      }
    }
    const supported = borne.get(body);
    if (!supported) return false;
    let low = 0;
    let high = phases.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (phases[middle]!.interval.end <= start) low = middle + 1;
      else high = middle;
    }
    let before: readonly number[] | undefined;
    for (let phase = low; phase < phases.length; ++phase) {
      const interval = phases[phase]!.interval;
      if (interval.start >= end) break;
      if (!supported.has(phase)) return false;
      const now = touching(phase, body);
      if (before && !isPlaced(interval.start)) {
        if (now.length !== before.length) return false;
        const prior = new Set(before);
        if (!now.every((relation) => prior.has(relation))) return false;
      }
      for (const relation of now)
        for (const other of owners.get(relation)!) {
          if (other === body) continue;
          const { fixed, rig } = staging.bodies[other]!;
          if (fixed) continue;
          if (rig.links.some(({ count }) => count > 0) ||
              touching(phase, other).some((bond) =>
                owners.get(bond)!.some((one) => one !== other && one !== body)))
            return false;
        }
      before = now;
    }
    return before !== undefined;
  };

  // Only cut at a prescribed position with support on both sides. Keep
  // consecutive unknowns together, including takeoff, flight and landing.
  const partition = (open: readonly IMovement.ILed[]): readonly IMovement.ILed[] =>
    open.flatMap((one): IMovement.ILed[] => {
      const { body, interval } = one;
      if (settled(body, interval)) return [one];
      const placed = goals.get(body)!;
      if (!placed.length) return [one];
      const cuts = new Set<number>();
      for (const goal of placed)
        for (const second of [goal.start, goal.end])
          if (interval.start < second && second < interval.end) cuts.add(second);
      if (!cuts.size) return [one];
      const supported = new Set<number>();
      for (const held of holders)
        if (held.body === body && held.relations.length) supported.add(held.phase);
      const result: IMovement.ILed[] = [];
      let start = interval.start;
      let prior: boolean | undefined;
      const append = (end: number): void => {
        const known = settled(body, { start, end });
        if (known === prior) start = result.pop()!.interval.start;
        result.push({ body, interval: { start, end } });
        prior = known;
        start = end;
      };
      for (const phase of supported) {
        const second = phases[phase]!.interval.start;
        if (!supported.has(phase - 1) || phases[phase - 1]!.interval.end !== second)
          cuts.delete(second);
      }
      for (let phase = 1; phase < phases.length; ++phase) {
        const second = phases[phase]!.interval.start;
        if (second >= interval.end) break;
        if (cuts.has(second) && supported.has(phase) && start < second) append(second);
      }
      if (!result.length) return [one];
      append(interval.end);
      return result;
    });
  return Object.assign(settled, { partition });
}

