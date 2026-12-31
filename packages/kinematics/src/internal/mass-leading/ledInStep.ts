import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { findLed } from "./findLed";

/**
 * The times in which one step has to find how the mass of a body moves.
 *
 * What an earlier step has finished is left out, so the mass goes on from the state there.
 * What an event decides later is in none of them, as nobody prepares for what is not known.
 *
 * @param times The times that count. Absent, those in which the mass leads the root.
 */
export function ledInStep(
  timed: ITimed,
  step: number,
  times: readonly IMovement.ILed[] = findLed(timed),
): readonly ILedNow[] {
  const { schedule, steps } = timed;
  if (!times.length) return [];
  const stretches = new Map<number, { from: number; to: number }[]>();
  for (const { body, from, to } of steps[step]!.stretches) {
    const span = { from: schedule.seconds[from]!, to: schedule.seconds[to]! };
    const list = stretches.get(body);
    if (list) list.push(span);
    else stretches.set(body, [span]);
  }
  return times.flatMap(({ body, interval }) => {
    let first = Infinity;
    let last = -Infinity;
    for (const { from, to } of stretches.get(body) ?? []) {
      if (from >= interval.end || interval.start >= to) continue;
      first = Math.min(first, from);
      last = Math.max(last, to);
    }
    if (first === Infinity) return [];
    const start = Math.max(interval.start, first);
    const until = Math.min(interval.end, last);
    return [{ body, interval: { start, end: interval.end }, until }];
  });
}

/** A time in which the mass of a body moves its root, as far as one step works on it. */
interface ILedNow extends IMovement.ILed {
  /** The last second that this step finishes. A later step goes on from there. */
  readonly until: number;
}
