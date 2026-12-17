import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import type { IInterval } from "./IInterval";
import { SWING_TWIST_REACH_MARGIN } from "./SWING_TWIST_REACH_MARGIN";

/*
 * The swings in [0, 180] at which the abduction lies in a rig interval within
 * [-180, 180]. On the near reading the abduction is `atan2(c sin s, cos s)`,
 * whose size on `c`'s side runs monotonically from 0 to half a turn as the
 * swing does; the far reading's is that less half a turn on the same side. A
 * size `t` is reached at `s = atan2(sin t, |c| cos t)`.
 */
export function swingsOfLongitude(
  a: IInterval,
  c: number,
  far: boolean,
): IInterval | null {
  const side: number = c > 0 ? 1 : -1;
  const first: number = a.low * side + (far ? 180 : 0);
  const second: number = a.high * side + (far ? 180 : 0);
  const least: number = Math.max(0, Math.min(first, second));
  const most: number = Math.min(180, Math.max(first, second));
  if (least > most) return null;
  function at(t: number): number {
    return Math.atan2(Math.sin(t / RAD2DEG), Math.abs(c) * Math.cos(t / RAD2DEG)) *
      RAD2DEG;
  }
  return {
    low: Math.max(0, at(least) - SWING_TWIST_REACH_MARGIN),
    high: Math.min(180, at(most) + SWING_TWIST_REACH_MARGIN),
  };
}
