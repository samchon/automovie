import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMovieMotionVehicleDrive as Drive } from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { routeIndex } from "./routeIndex";

/** On a straight the front wheels countersteer the full body yaw. The
 * unlocked rear axle rolls at cos(yaw) times the path speed. Integrate
 * this projection exactly on each linear entry and exit ramp. */
export function prepareSlides(
  route: IRoute, slips: readonly Drive.ISlip[], wheelbase: number, limit: { min: number; max: number },
) {
  const offsets: number[] = [];
  let length = 0;
  for (const leg of route.legs) {
    offsets.push(length);
    length += leg.length;
  }
  let index = 0;
  let previous = 0;
  let delta = 0;
  const windows: {
    from: number; to: number; width: number; angle: number; radians: number;
    handbrake?: boolean; rate: number; entry: number; total: number; delta: number;
  }[] = [];
  for (
    const { from, to, angle, ramp, friction, front, peak, handbrake } of
    slips
  ) {
    if (!(previous <= from && from < to && to <= length && ramp >= 0 &&
        friction > 0 && peak > 0 && front > 0 && front <= wheelbase &&
        Math.abs(angle) < 90 && limit.min <= -angle && -angle <= limit.max &&
        Number.isFinite(peak + friction + ramp))) return null;
    previous = to;
    const grip = friction * Gravity.STANDARD;
    while (index < route.legs.length && offsets[index]! < to) {
      const leg = route.legs[index]!;
      const origin = offsets[index]!;
      const end = origin + leg.length;
      if (end > from) {
        const profile = leg.profile;
        if (
          leg.curvature ||
          leg.grade ||
          leg.reverse ||
          profile.type !== "profile"
        )
          return null;
        const { initial, final, peak: speed, ramp: rise, brake } = profile;
        if ((from < origin + (initial +
          speed) * rise / 2 &&
          Math.abs(speed - initial) > grip * rise) ||
            (to > end - (final +
              speed) * brake / 2 &&
              Math.abs(speed - final) > grip * brake)) return null;
      }
      if (end > to) break;
      ++index;
    }
    const span = to - from;
    const width = Math.min(span / 2, ramp);
    const radians = angle * Q.DEG2RAD;
    const entry = radians ? width * Math.sin(radians) / radians : width;
    const rate = Math.cos(radians);
    const total = handbrake ? 0 : 2 * entry + (span - 2 * width) * rate;
    windows.push({
      from,
      to,
      width,
      angle,
      radians,
      handbrake,
      rate,
      entry,
      total,
      delta,
    });
    delta += total - span;
  }
  return (sample: Pick<IRoute.ISample, "index" | "distance">) => {
    const s = offsets[sample.index]! + sample.distance;
    const row = windows[routeIndex(windows, s, (window) => window.from)];
    if (!row || s < row.from) return { yaw: 0, delta: 0, rate: 1 };
    const { from, to, width, angle, radians, handbrake, rate, entry, total, delta } = row;
    if (s >= to)
      return { yaw: 0, delta: delta + (total - (to - from)), rate: 1 };
    const x = s - from;
    const distance = Math.min(x, to - s);
    if (distance >= width) return { yaw: angle, rate: handbrake ? 0 : rate,
      delta: delta + ((handbrake ? 0 : entry + (x - width) * rate) - x) };
    const share = distance / width;
    if (handbrake) return { yaw: angle * share, delta: delta - x, rate: 0 };
    const rolled = radians
      ? width * Math.sin(radians * share) / radians
      : distance;
    return {
      yaw: angle * share,
      delta: delta + ((x < width ? rolled : total - rolled) - x),
      rate: Math.cos(radians * share),
    };
  };
}
