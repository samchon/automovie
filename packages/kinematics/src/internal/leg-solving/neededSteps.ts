import type { ITimed } from "./ITimed";

/**
 * Find the steps whose work is needed when everything from a second on is planned anew.
 *
 * Those are the steps that begin before it, with all that these wait for.
 *
 * @returns Their numbers.
 */
export function neededSteps(
  { steps, schedule: { seconds } }: Pick<ITimed, "steps" | "schedule">,
  end: number,
): ReadonlySet<number> {
  const needed: Set<number> = new Set();
  // A step waits only for those with a smaller number, so propagating predecessor marks in one
  // backward pass visits each edge at most once in O(V + E).
  for (let step: number = steps.length - 1; step >= 0; --step) {
    const { stretches, runs, after } = steps[step]!;
    let isNeeded: boolean = needed.has(step);
    if (!isNeeded) {
      for (let i: number = 0; i < stretches.length; ++i) {
        if (seconds[stretches[i]!.from]! < end) {
          isNeeded = true;
          break;
        }
      }
    }
    if (!isNeeded) {
      for (let i: number = 0; i < runs.length; ++i) {
        if (seconds[runs[i]!.from]! < end) {
          isNeeded = true;
          break;
        }
      }
    }
    if (!isNeeded) continue;
    needed.add(step);
    for (let i: number = 0; i < after.length; ++i) needed.add(after[i]!);
  }
  return needed;
}
