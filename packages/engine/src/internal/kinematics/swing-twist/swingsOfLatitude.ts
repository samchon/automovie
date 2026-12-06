import { SWING_TWIST_REACH_MARGIN } from "./SWING_TWIST_REACH_MARGIN";
import type { IInterval } from "./IInterval";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";

/*
 * The swings in [0, 180] at which `asin(k sin s)`, degrees, lies in an interval
 * within [-90, 90]: `sin s` between the interval's sines over `k`, which is a
 * swing interval and its mirror about a quarter turn.
 */
export function swingsOfLatitude(f: IInterval, k: number): IInterval[] {
  const low: number = Math.sin(f.low / RAD2DEG) - 1e-9;
  const high: number = Math.sin(f.high / RAD2DEG) + 1e-9;
  if (Math.abs(k) < 1e-12)
    return low <= 0 && high >= 0 ? [{ low: 0, high: 180 }] : [];
  const least: number = Math.max(0, Math.min(low / k, high / k));
  const most: number = Math.min(1, Math.max(low / k, high / k));
  if (least > most) return [];
  const first: number = Math.asin(least) * RAD2DEG;
  const last: number = Math.asin(most) * RAD2DEG;
  return [
    {
      low: Math.max(0, first - SWING_TWIST_REACH_MARGIN),
      high: Math.min(180, last + SWING_TWIST_REACH_MARGIN),
    },
    {
      low: Math.max(0, 180 - last - SWING_TWIST_REACH_MARGIN),
      high: Math.min(180, 180 - first + SWING_TWIST_REACH_MARGIN),
    },
  ];
}
