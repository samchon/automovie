import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { rootSections } from "../root-carrying/rootSections";
import type { ITimed } from "./ITimed";

/** Declaration numbers in their original order for one step of this schedule. */
export interface IStepInputs {
  readonly changes: readonly number[];
  readonly relations: readonly number[];
  readonly turns: readonly number[];
  readonly durations: readonly number[];
  readonly unplaced: readonly number[];
  readonly wishes: ReadonlyMap<number, readonly number[]>;
}

/**
 * Decide who reads each declaration once for a play. A newly placed rest or a
 * body start changes the values, so readers take them from the current staging.
 * A new order or schedule starts another play with its own lists.
 */
export function prepareStepInputs(
  timed: ITimed,
  need: "all" | "contacts" = "all",
): readonly IStepInputs[] {
  const { staging, schedule: { seconds }, steps } = timed;
  const wishes = new Map<number, number[]>();
  const inputs = steps.map(() => ({
    changes: [] as number[], relations: [] as number[], turns: [] as number[],
    unplaced: [] as number[], durations: [] as number[], wishes,
  }));
  const stretches = staging.bodies.map((): {
    step: number; from: number; start: number; end: number;
  }[] => []);
  for (const [step, one] of steps.entries())
    for (const { body, from, to } of one.stretches)
      stretches[body]!.push({ step, from, start: seconds[from]!, end: seconds[to]! });

  const at = (bodies: readonly number[], second: number): Set<number> => {
    const result = new Set<number>();
    for (const body of bodies)
      for (const { step, start, end } of stretches[body] ?? [])
        if (start <= second && second <= end) result.add(step);
    return result;
  };
  for (const [number, { statement, frames, from, bodies }] of staging.statements.entries()) {
    if (need === "contacts" && statement.type !== "relation") continue;
    if (statement.type === "replace") {
      const begun = new Set<number>();
      for (const body of bodies.subarray(statement.ends.length))
        if (staging.bodies[body]?.from === from)
          for (const stretch of stretches[body]!)
            if (stretch.from === from) begun.add(stretch.step);
      for (const step of begun) inputs[step]!.changes.push(number);
    } else if (statement.type === "relation") {
      const current = at(frames.slice(0, 2).flatMap(bodiesOfFrame), seconds[from]!);
      let first = Infinity;
      for (const step of current) {
        inputs[step]!.relations.push(number);
        first = Math.min(first, step);
      }
      if (first !== Infinity) inputs[first]!.turns.push(number);
    } else if (statement.type === "goal" && statement.aim.type === "frame") {
      const own = frames[1]!;
      const roots = own.type === "fixed" && own.link === 0
        ? [own.body]
        : own.type === "derived" && own.rule.type === "mass" ? own.bodies : [];
      const other = new Set(bodiesOfFrame(frames[0]!));
      for (const body of roots) {
        if (other.has(body)) continue;
        const list = wishes.get(body);
        if (!list) wishes.set(body, [number]);
        else if (list.at(-1) !== number) list.push(number);
      }
    }
  }
  if (need === "contacts") return inputs;
  for (const [number, { from, to, prefers }] of staging.durations.entries()) {
    if (prefers === null || typeof prefers === "number" || prefers.type !== "reach") continue;
    const start = seconds[from]!;
    const end = seconds[to]!;
    if (start === Infinity || end === Infinity) continue;
    let last = 0;
    for (const step of at(bodiesOfFrame(prefers.frame), start)) last = Math.max(last, step);
    for (const step of at(bodiesOfFrame(prefers.to), end)) last = Math.max(last, step);
    inputs[last]?.durations.push(number);
  }
  for (const { body, by, interval } of rootSections(timed, true)) {
    if (by !== "rest" || interval.start !== seconds[staging.bodies[body]!.from]) continue;
    for (const { start, step } of stretches[body]!)
      if (start === interval.start && inputs[step]!.unplaced.at(-1) !== body)
        inputs[step]!.unplaced.push(body);
  }
  return inputs;
}
