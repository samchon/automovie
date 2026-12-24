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
  const low: number = gain + braking > 0
    ? Math.max(
        0,
        (gain * start ** 2 + braking * end ** 2 - 2 * gain * braking * (to - from)) / (gain + braking),
      )
    : Math.min(start, end) ** 2;
  return straightProfile(
    [
      from,
      from + changeWay(low, start ** 2, braking),
      to - changeWay(low, end ** 2, gain),
      to,
    ],
    [start ** 2, low, low, end ** 2],
    [null, null, null],
  );
}
