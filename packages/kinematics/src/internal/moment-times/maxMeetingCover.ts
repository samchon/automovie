import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { isUnbounded } from "./isUnbounded";

/**
 * Sound outward upper bound on `joinCovers(goers, t, recedes)` for every `t <= at`
 * and every nonnegative target recession `recedes >= 0`.
 *
 * Removing the terminal braking constraint gives the pointwise maximum speed profile
 * `v*(u) = min(speed, start + acceleration * u)` over `0 <= u <= elapsed`. Its integral
 * strictly upper-bounds `coverDistance` for every arrival speed while keeping exact
 * monotonicity in time and preserving any `wants` cap.
 */
export function maxMeetingCover(
  goers: readonly AutoMovieKinematicsMeetingTime.IGoer[],
  at: number,
  endSlack: number = 0,
): number {
  let sum: number = 0;
  for (const goer of goers) {
    if (at < goer.leaves) continue;
    if (at === goer.leaves && !isUnbounded(goer)) continue;
    const elapsed: number = at + endSlack - goer.leaves;
    if (elapsed < 0) continue;
    const { start, speed, acceleration, detour, wants } = goer;
    let way: number;
    if (speed !== null && start > speed) {
      // `coverDistance` rejects every arrival speed when initial speed exceeds the speed cap.
      continue;
    } else if (acceleration === null) {
      way = speed === null ? Infinity : speed * elapsed;
    } else if (speed === null) {
      way = start * elapsed + 0.5 * acceleration * elapsed * elapsed;
    } else {
      const ramp: number = Math.min(elapsed, (speed - start) / acceleration);
      const cruise: number = elapsed - ramp;
      way = start * ramp + 0.5 * acceleration * ramp * ramp + speed * cruise;
    }
    if (wants !== null) {
      const share: number = wants.seconds > 0 ? elapsed / wants.seconds : Infinity;
      const wished: number = wants.power > 0
        ? wants.distance * AutoMovieGeometryMath.pow(share, 1 / wants.power)
        : share < 1
          ? 0
          : Infinity;
      if (wished < way) way = wished;
    }
    if (way === Infinity) return Infinity;
    if (way > 0) sum += way / detour;
  }
  return sum * (1 + ROUNDING);
}

/** Outward rounding allowance for the summed speed integral. */
const ROUNDING: number = 64 * Number.EPSILON;
