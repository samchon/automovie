import { contactNeighbours } from "../contact-placing/contactNeighbours";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { rootSections } from "../root-carrying/rootSections";
import type { IStepInputs } from "./IStepInputs";
import type { ITimed } from "./ITimed";
/**
 * Decide who reads each declaration once for a play. A newly placed rest or a
 * body start changes the values, so readers take them from the current staging.
 * A new order or schedule starts another play with its own lists.
 */
export function prepareStepInputs(
  timed: ITimed,
  need: "all" | "contacts" = "all",
): readonly IStepInputs[] {
  return planSteps(timed, need).inputs;
}

export namespace prepareStepInputs {
  /** Bind the step order and its clock for one play. Only the root givers can change at a rest. */
  export function forPlay(timed: ITimed, need: "all" | "contacts" = "all"): {
    readonly neighbours?: ReturnType<typeof contactNeighbours>;
    readonly inputs: readonly IStepInputs[];
    readonly renew: (rested: ITimed, step: number) => void;
  } {
    const plan = planSteps(timed, need);
    if (timed.steps.length < 2) return plan;
    let select: ReturnType<typeof contactNeighbours> | undefined;
    return {
      ...plan,
      neighbours: (requested) => {
        select ??= contactNeighbours(timed);
        return select(requested);
      },
    };
  }
}

function planSteps(timed: ITimed, need: "all" | "contacts") {
  const { staging, schedule: { seconds }, steps } = timed;
  const wishes = new Map<number, number[]>();
  const inputs = Array.from({ length: steps.length }, () => ({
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
  const pending = new Set<number>();
  let slots = timed.roots?.slots;
  if (need === "contacts") return { inputs, renew };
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
  renew(timed);
  return { inputs, renew };

  function renew(rested: ITimed, changed?: number): void {
    const sections = rootSections(rested, true);
    const current = slots;
    if (changed !== undefined && current && rested.schedule === timed.schedule &&
        rested.holders === timed.holders && rested.ways === timed.ways) {
      const affected = new Set<number>();
      for (const number of inputs[changed]!.relations) {
        const { frames, statement } = staging.statements[number]!;
        if (statement.type !== "relation" || statement.meet !== "frames") continue;
        if (frames[0]!.type !== "fixed" || frames[1]!.type !== "fixed") return rebuild();
        for (const frame of frames.slice(0, 2))
          if (frame.type === "fixed" && frame.body >= 0) affected.add(frame.body);
      }
      for (const body of affected) {
        const slot = current.get(body);
        if (!slot) continue;
        const section = sections[slot.index];
        if (section?.body !== body) return rebuild();
        for (const { start, step } of stretches[body]!) {
          if (start !== section.interval.start || start !== seconds[staging.bodies[body]!.from]) continue;
          const { unplaced } = inputs[step]!;
          const index = unplaced.indexOf(body);
          if (section.by === "rest" && index < 0) {
            unplaced.push(body);
            unplaced.sort((a, b) => current.get(a)!.index - current.get(b)!.index);
            pending.add(step);
          } else if (section.by !== "rest" && index >= 0) {
            unplaced.splice(index, 1);
            if (!unplaced.length) pending.delete(step);
          }
        }
      }
      return;
    }
    rebuild();

    function rebuild(): void {
      slots = rested.roots?.staging === rested.staging ? rested.roots.slots : undefined;
      for (const step of pending) inputs[step]!.unplaced.length = 0;
      pending.clear();
      for (const { body, by, interval } of sections) {
        if (by !== "rest" || interval.start !== seconds[rested.staging.bodies[body]!.from]) continue;
        for (const { start, step } of stretches[body]!) {
          const { unplaced } = inputs[step]!;
          if (start !== interval.start || unplaced.at(-1) === body) continue;
          if (unplaced.length === 0) pending.add(step);
          unplaced.push(body);
        }
      }
    }
  }
}
