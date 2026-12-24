import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import type { ICover } from "./ICover";

/**
 * The greatest straight distance that somebody can cover in a time, and what bounds it.
 *
 * The speed rises with the full gain to a peak and falls with the full braking to the
 * speed at the end. A wish covers no more than what it wants that time for. The distance
 * never falls when the time grows.
 *
 * @param seconds Seconds since it left.
 * @returns The distance in metres. Negative infinity when the speed at the begin cannot
 *   become that at the end in so short a time.
 * @reference Ruckig 14c9814f, src/ruckig/position_second_step1.cpp, `time_acc0` and `time_none`: full gain, the greatest speed, full braking. Departure: solved for the distance in a given time.
 */
export function coverDistance(
  { start, end, speed, acceleration, braking, detour, wants }: AutoMovieKinematicsMeetingTime.IGoer,
  seconds: number,
): ICover {
  const gain: number = acceleration === null ? 0 : 1 / acceleration;
  const loss: number = braking === null ? 0 : 1 / braking;
  const free: number = gain + loss > 0
    ? (seconds + start * gain + end * loss) / (gain + loss)
    : Infinity;
  const peak: number = Math.min(speed ?? Infinity, free);
  let way: number = Infinity;
  let limit: ICover["limit"] = "wish";
  if (peak < Math.max(start, end)) way = -Infinity;
  else if (peak < Infinity)
    way =
      peak * (seconds - (peak - start) * gain - (peak - end) * loss) +
      ((peak * peak -
        start * start) * gain +
        (peak * peak -
        end * end) * loss) / 2;
  if (peak < Infinity) limit = peak < free ? "speed" : "change";
  if (wants !== null) {
    const share: number = wants.seconds > 0
      ? seconds / wants.seconds
      : Infinity;
    const wished: number = wants.power > 0
      ? wants.distance * AutoMovieGeometryMath.pow(share, 1 / wants.power)
      : share < 1
        ? 0
        : Infinity;
    if (wished < way) {
      way = wished;
      limit = "wish";
    }
  }
  return { distance: way / detour, limit };
}
