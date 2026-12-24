import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";

/**
 * The plan from a second on: all that came up to it keeps its second.
 *
 * The end of the staging is no movement. When nobody stated it, it stays open and still
 * follows what comes last.
 */
export function keepPast(plan: IMomentPlan, { seconds, late, wishes }: IMomentSolution, second: number): IMomentPlan {
  const now: number = Math.max(plan.now ?? 0, second);
  return {
    ...plan,
    seconds: plan.seconds.map((known: number | null, moment: number): number | null =>
      known === null && moment !== 1 && seconds[moment] <= now ? seconds[moment] : known),
    late,
    now,
    before: seconds,
    wishes,
  };
}
