import { partStaging } from "../movement-plan/partStaging";
import { sameInput } from "../span-recalling/sameInput";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

/**
 * Keep only settled, silent pose solves for the single possible replay of a load.
 * A step downstream of a changed load, holder, common mass, gap or loose run has
 * to ask again. Even elsewhere compare the actual numbered question, including
 * its guess, rates and two neighbours. The check and the report still read the
 * movement of this play, including all other bodies, in the original order.
 */
export function replayLoads(solve: Solve) {
  const saved = new Map<number, (Entry | undefined)[]>();
  const complete = new Set<number>();
  const rejected = new Set<number>();
  let affected: ReadonlySet<number> | undefined;
  let step = -1;
  let cursor = 0;
  const solvePose: Solve = (unit, asked) => {
    if (step < 0 || affected?.has(step)) return solve(unit, asked);
    const slot = cursor++;
    let entries = saved.get(step);
    if (affected !== undefined) {
      const old = entries?.[slot];
      if (old !== undefined && unit === old.unit && sameInput(asked, old.asked))
        return old.answer;
      return solve(unit, asked);
    }
    const answer = solve(unit, asked);
    if (
      answer.success &&
      answer.value.stopped === "settled" &&
      !answer.warnings?.length
    ) {
      if (entries === undefined) saved.set(step, entries = []);
      entries[slot] = { unit, asked, answer };
    } else rejected.add(step);
    return answer;
  };
  return {
    solvePose,
    independent: (number: number): boolean => complete.has(number),
    enter: (number: number): void => { step = number; cursor = 0; },
    restart: (
      timed: ITimed,
      movement: Pick<IMovement, "gaps" | "masses">,
      loaded: readonly number[],
    ): void => {
      const groups = partStaging(timed, timed.requests, timed.schedule.seconds);
      const byBody: number[][] = timed.staging.bodies.map(() => []);
      const rows: (readonly number[] | Int32Array)[] = [];
      const join = (row: readonly number[] | Int32Array): void => {
        if (row.length < 2) return;
        for (const body of row) if (body >= 0) byBody[body]!.push(rows.length);
        rows.push(row);
      };
      for (const { bodies } of groups) join(bodies);
      for (const { bodies } of movement.masses) join(bodies);
      for (const { a, b } of movement.gaps ?? []) join([a.body, b.body]);
      const changed = new Set(loaded);
      const visited = new Set<number>();
      for (const body of changed)
        for (const number of byBody[body]!) {
          if (visited.has(number)) continue;
          visited.add(number);
          for (const member of rows[number]!)
            if (member >= 0) changed.add(member);
        }
      const again = new Set<number>();
      for (const [number, { stretches, after, runs }] of timed.steps.entries())
        if (
          runs.length > 0 || stretches.some(({ body }) => changed.has(body)) || after.some((
          prior,
        ) => again.has(prior))
        )
          again.add(number);
      affected = again;
      for (const number of again) saved.delete(number);
      // A step can own the final movement of an entire disconnected component.
      // A second stretch of a body, or a reader in a different step, prevents
      // splicing its result even when its individual pose calls can be reused.
      const owner = new Map<number, number>();
      for (const [number, { stretches }] of timed.steps.entries())
        for (const { body } of stretches) {
          const previous = owner.get(body);
          owner.set(body, previous === undefined || previous === number ? number : -1);
        }
      const joined = new Set<number>();
      for (const row of rows) {
        const single = owner.get(row[0]!);
        if (row.some((body) => owner.get(body) !== single))
          for (const body of row) joined.add(body);
      }
      for (const [number, { stretches, after }] of timed.steps.entries()) {
        if (again.has(number) || rejected.has(number) || after.length !== 0)
          continue;
        if (
          stretches.every(({ body }) => owner.get(body) === number && !joined.has(body))
        )
          complete.add(number);
      }
      for (const { after } of timed.steps)
        for (const number of after) complete.delete(number);
    },
  };
}
type Solve = IPasses["solvePose"];

type Entry = {
  readonly unit: string;
  readonly asked: Parameters<Solve>[1];
  readonly answer: ReturnType<Solve>;
};
