import { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyRefusal } from "./IBodyRefusal";

/** How many opposing limits a refusal names. */
const NAMED: number = 6;

/** Name the limit that a solve missed most, and those that it missed or strained against beside it. */
export function bodyRefusal(outcome: Solve.IConstrainedOutcome, groups: readonly IBodyGroup[]): IBodyRefusal {
  const limits = new Map<string, { task: string; filmSecond: number; miss: number; force: number }>();
  for (const [g, { group: { kinds, values }, time, name }] of groups.entries())
    for (let r: number = 0; r < kinds.length; ++r) {
      if (kinds[r] === Solve.ConstrainedRow.preferred) continue;
      const miss: number = kinds[r] === Solve.ConstrainedRow.atMost ? Math.max(0, values[r]!) : Math.abs(values[r]!);
      const force: number = Math.abs(outcome.forces[g]![r]!);
      if (miss === 0 && force === 0) continue;
      const task: string = name(r);
      const known = limits.get(task);
      if (!known || known.miss < miss || (known.miss === miss && known.force < force))
        limits.set(task, { task, filmSecond: time, miss, force });
    }
  const [worst, ...others] = [...limits.values()].sort((a, b) => b.miss - a.miss || b.force - a.force);
  return {
    termination: outcome.termination === "infeasible" ? "infeasible" : "exhausted",
    witness: {
      task: worst?.task ?? "body", ...worst ? { filmSecond: worst.filmSecond } : {},
      iterations: outcome.trials,
      // A row's scale is a millimetre or a quarter of a degree.
      measured: outcome.violation, bound: 0, unit: "row",
      conflicts: others.slice(0, NAMED).map(({ task, filmSecond }) => ({ task, filmSecond })),
      interval: { start: Math.min(...groups.map(({ time }) => time)), end: Math.max(...groups.map(({ time }) => time)) },
    },
  };
}
