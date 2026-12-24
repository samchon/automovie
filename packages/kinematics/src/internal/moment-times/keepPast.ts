import type { IGivenBound } from "./IGivenBound";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";

/**
 * The plan from a second on: all that came up to it keeps its second.
 *
 * The end of the staging is no movement. When nobody stated it, it stays open and still
 * follows what comes last.
 *
 * A bound that was left out stays so when both its moments have passed. Any other one is asked
 * for again, because what comes now may leave room for it.
 */
export function keepPast(
  plan: IMomentPlan,
  { seconds, late, wishes, given, told }: IMomentSolution,
  second: number,
): IMomentPlan {
  const now: number = Math.max(plan.now ?? 0, second);
  return {
    ...plan,
    seconds: plan.seconds.map(
      (known: number | null, moment: number): number | null =>
        known === null && moment !== 1 && seconds[moment] <= now
          ? seconds[moment]
          : known,
    ),
    late,
    now,
    before: seconds,
    wishes,
    given: given.filter(
      ({ from, to }: IGivenBound): boolean => seconds[from] <= now && seconds[to] <= now,
    ),
    told,
  };
}
