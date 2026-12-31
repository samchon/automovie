import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { isWeighed } from "../mass-leading/isWeighed";

/**
 * Whether a mass leads the root of every body that a contact could bear.
 *
 * Only then does no miss of the balance open a correction, wherever it lies: `chooseSpans` drops the misses of
 * a body whose mass leads it. The miss of any other body opens its joints and can widen a span beside it.
 * Without a contact, gravity or weight no balance is read, so there is nothing to put off either.
 *
 * @param until The second up to which the movement is looked at.
 */
export function leadsEveryLoad(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  masses: IMovement["masses"],
  until: number,
): boolean {
  const { gravity } = staging.staging;
  if (gravity.x === 0 && gravity.y === 0 && gravity.z === 0) return false;
  const led = new Map<number, IAutoMovieMotionInterval[]>();
  for (const { bodies, interval, leads } of masses) {
    if (leads === false) return false;
    for (const body of bodies) {
      const own = led.get(body);
      if (own) own.push(interval);
      else led.set(body, [interval]);
    }
  }
  if (led.size === 0) return false;
  const borne = schedule.phases.filter(({ relations, interval }) => relations.length > 0 && interval.start <= until);
  if (borne.length === 0) return false;
  return staging.bodies.every(({ fixed, rig, from, to }, body) => {
    if (fixed || !isWeighed(rig, rig.mass === null ? passes.weighRig?.(rig).masses : undefined)) return true;
    const own = led.get(body) ?? [];
    return borne.every(({ interval }) => {
      const start = Math.max(interval.start, schedule.seconds[from]!);
      const end = Math.min(interval.end, schedule.seconds[to]!, until);
      return start > end || own.some((one) => one.start <= start && end <= one.end);
    });
  });
}
