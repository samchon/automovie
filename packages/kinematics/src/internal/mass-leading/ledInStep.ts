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
  return times.flatMap(({ body, interval }) => {
    const own: readonly { readonly from: number; readonly to: number }[] = steps[step]!.stretches
      .filter((one) => one.body === body)
      .map(({ from, to }) => ({ from: schedule.seconds[from]!, to: schedule.seconds[to]! }))
      .filter(({ from, to }) => from < interval.end && interval.start < to);
    if (own.length === 0) return [];
    const start: number = Math.max(interval.start, Math.min(...own.map((
      { from },
    ) => from)));
    const until: number = Math.min(interval.end, Math.max(...own.map(({ to }) => to)));
    return [{ body, interval: { start, end: interval.end }, until }];
  });
}

/** A time in which the mass of a body moves its root, as far as one step works on it. */
interface ILedNow extends IMovement.ILed {
  /** The last second that this step finishes. A later step goes on from there. */
  readonly until: number;
}
