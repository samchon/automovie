import type { ITimed } from "../leg-solving/ITimed";
import type { IMassAsked } from "../mass-leading/IMassAsked";
import type { IPosedTarget } from "../target-solving/IPosedTarget";

/**
 * Tell up to which second a movement is corrected when it is planned anew from a known cut on.
 *
 * Only what lies before the cut is played. A freedom that crosses the cut is on its way to the first target
 * behind it, and it passes there in the direction of the next one. So both targets count for each freedom,
 * and what is missed behind them is left to the leg that begins at the cut.
 *
 * @param targets The poses through which the movement was led, in order of time.
 * @param masses Masses whose way this step finishes. Their support solution couples the departure
 *   to later poses in the same stretch, even beyond the two neighbours of a cubic.
 * @returns The second, or infinity where nothing is called off.
 */
export function lookUntil(
  { cut: moment, schedule: { seconds } }: Pick<ITimed, "cut" | "schedule">,
  targets: readonly Pick<IPosedTarget, "second" | "laid">[],
  masses: readonly IMassAsked[] = [],
): number {
  if (moment === null) return Infinity;
  const cut: number = seconds[moment]!;
  let until: number = cut;
  const carried = new Map<number, number>();
  for (const { body, interval, until: finish = interval.end, isLed } of masses)
    if (isLed && interval.start < cut && cut < finish) carried.set(body, finish);
  /** How many targets behind the cut each freedom has met. */
  const met: Map<string, number> = new Map();
  for (const { second, laid } of targets) {
    if (second < cut) continue;
    for (const { body, root, coordinates } of laid) {
      if (second <= (carried.get(body) ?? -Infinity)) until = second;
      for (const freedom of [...(root ? ["root"] : []), ...coordinates]) {
        const key: string = `${body}/${freedom}`;
        const count: number = met.get(key) ?? 0;
        if (count === 2) continue;
        met.set(key, count + 1);
        until = second;
      }
    }
  }
  return until;
}
