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
  // A step waits only for those with a smaller number, so one way back finds them all.
  for (let step: number = steps.length - 1; step >= 0; --step) {
    const { stretches, runs } = steps[step]!;
    const isBefore: boolean = [...stretches, ...runs].some(
      ({ from }) => seconds[from]! < end,
    );
    if (
      isBefore ||
      [...needed].some((later) => steps[later]!.after.includes(step))
    )
      needed.add(step);
  }
  return needed;
}
