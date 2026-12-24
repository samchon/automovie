import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { keepPast } from "./keepPast";

/** The plan after an event: its moment stands at the measured second, and what waits for it comes. */
export function passEvent(
  plan: IMomentPlan,
  solution: IMomentSolution,
  event: number,
  second: number,
): IMomentPlan {
  const kept: IMomentPlan = keepPast(plan, solution, second);
  return {
    ...kept,
    seconds: kept.seconds.map(
      (known: number | null, moment: number): number | null =>
        moment === event ? second : known,
    ),
    never: new Set(
      [...kept.never].filter((moment: number): boolean => moment !== event),
    ),
  };
}
