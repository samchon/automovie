import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { carriedBy } from "./carriedBy";

/** Numbers of the bodies that a step moves and of those that they carry then, rising. */
export function bodiesOfStep(
  timed: Pick<ITimed, "staging" | "schedule" | "holders" | "steps">,
  step: number,
): readonly number[] {
  const { schedule: { phases, seconds }, steps } = timed;
  const all: Set<number> = new Set();
  for (const { body, from, to } of steps[step]!.stretches) {
    all.add(body);
    for (const [phase, { interval }] of phases.entries())
      if (overlapInTime(interval, { start: seconds[from]!, end: seconds[to]! }))
        carriedBy(timed, [body], phase).forEach((
        one,
      ) => all.add(one));
  }
  return [...all].sort((a, b) => a - b);
}
