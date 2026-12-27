import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingStretch } from "./ITimingStretch";
import { changeWay } from "./changeWay";
import { straightProfile } from "./straightProfile";

/**
 * The slowest profile under constant limits: braking, then gain to the end.
 *
 * Where the way is long enough it comes to a stop between both, and it can then wait
 * for as long as is asked.
 */
export function slowStraight(
  { gain, braking }: IStraightLimits,
  { from, to, start, end }: ITimingStretch,
): ITimingProfile {
  const startSquared = start * start;
  const endSquared = end * end;
  const low: number = gain + braking > 0
    ? Math.max(
        0,
        (gain * startSquared + braking * endSquared - 2 * gain * braking * (to - from)) / (gain + braking),
      )
    : Math.min(startSquared, endSquared);
  return straightProfile(
    [
      from,
      from + changeWay(low, startSquared, braking),
      to - changeWay(low, endSquared, gain),
      to,
    ],
    [startSquared, low, low, endSquared],
    [null, null, null],
  );
}
