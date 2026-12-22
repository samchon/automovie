import { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodySource } from "./IBodySource";

/** How many opposing limits a refusal names. */
const NAMED: number = 6;

/** What a solve left of one limit where it is worst. */
interface ILimit {
  readonly task: string;
  readonly filmSecond: number;
  readonly miss: number;
  readonly force: number;
  readonly unit: IBodySource.IUnit;
}

/**
 * Name the limit that a solve missed most, and those that it missed or strained
 * against beside it, each with the amount by which it is missed.
 */
export function bodyRefusal(outcome: Pick<Solve.IConstrainedOutcome, "termination" | "trials" | "held">, groups: readonly IBodyGroup[]): IBodyRefusal {
  const limits = new Map<string, ILimit>();
  let start: number = Infinity, end: number = -Infinity;
  for (const [g, { group: { kinds, values }, time, name, unit }] of groups.entries()) {
    start = Math.min(start, time);
    end = Math.max(end, time);
    const { forces, penalty } = outcome.held[g]!;
    for (let r: number = 0; r < kinds.length; ++r) {
      if (kinds[r] === Solve.ConstrainedRow.preferred) continue;
      const size = kinds[r] === Solve.ConstrainedRow.atMost ? (value: number): number => Math.max(0, value) : Math.abs;
      const miss: number = size(values[r]!);
      const force: number = size(forces[r]! + penalty * values[r]!);
      if (miss === 0 && force === 0) continue;
      const task: string = name(r);
      const known: ILimit | undefined = limits.get(task);
      if (!known || known.miss < miss || (known.miss === miss && known.force < force))
        limits.set(task, { task, filmSecond: time, miss, force, unit: unit(r) });
    }
  }
  const [worst, ...others] = [...limits.values()].sort((a, b) => b.miss - a.miss || b.force - a.force);
  return {
    termination: outcome.termination === "infeasible" ? "infeasible" : "exhausted",
    witness: {
      task: worst?.task ?? "body", ...worst ? { filmSecond: worst.filmSecond } : {},
      iterations: outcome.trials,
      measured: worst ? worst.miss * worst.unit.amount : 0, bound: 0, unit: worst?.unit.unit ?? "m",
      conflicts: others.slice(0, NAMED).map(({ task, filmSecond, miss, unit: { amount, unit } }) => ({
        task: miss > Solve.FEASIBLE ? `${task} (${Number((miss * amount).toPrecision(3))} ${unit})` : task, filmSecond })),
      interval: { start, end },
    },
  };
}
