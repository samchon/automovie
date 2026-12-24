import type { IAutoMovieMotionRowing } from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IRoute } from "./IRoute";
import { routeIndex } from "./routeIndex";

/** Freeze each stroke's drive share at its mean cadence to keep the phase
 * monotone while the hull accelerates. The last stroke can end mid-drive. */
export function prepareStrokeClock(
  clock: IEntityClock,
  rowing: IAutoMovieMotionRowing,
): IEntityClock | null {
  const { route } = clock;
  const { stroke, rhythm, slide, slip } = rowing;
  const { minimum, maximum, slope, intercept } = rhythm;
  if (!route || !(minimum > 0 && maximum >= minimum) ||
      ![stroke, rowing.catch, rowing.finish, rowing.clearance, slip.catch, slip.finish]
        .every((n) => n > 0 && Number.isFinite(n)) ||
      ![minimum, maximum].every((n) => slope * n + intercept > 0 && slope * n + intercept < 1) ||
      (slide &&
        !(slide.driveEnd > 0 &&
        slide.driveEnd <= 1 &&
        slide.recoveryStart >= 0 &&
        slide.recoveryStart < 1)))
    return null;
  const offsets: number[] = [];
  let length = 0;
  for (const leg of route.legs) {
    offsets.push(length);
    length += leg.length;
  }
  const total = length / stroke;
  // Two events per whole stroke plus the opening catch must fit in the
  // serializable sequence alongside all existing route events.
  if (
    !(total > 0 &&
    Math.ceil(total) * 2 + 1 + clock.instants.length < 0x1_0000_0000)
  )
    return null;
  const when = (turns: number): number => {
    if (turns >= total) return route.end;
    const d = turns * stroke;
    const i = routeIndex(offsets, d, (v) => v);
    // At a pause the distance is attained on arrival, before departure.
    if (i && d === offsets[i]) return route.legs[i - 1]!.end;
    return atDistance(route.legs[i]!, d - offsets[i]!);
  };
  const instants = [...clock.instants];
  const existing = new Set(instants.map(({ name }) => name));
  const drives: number[] = [];
  const catches: number[] = [route.start];
  if (existing.has("catch0")) return null;
  instants.push({ name: "catch0", time: route.start });
  for (let n = 0; n < total; ++n) {
    const next = Math.min(n + 1, total);
    const time = when(next);
    if (!(time > catches[n]!)) return null;
    const rate = 60 * (next - n) / (time - catches[n]!);
    const drive = slope * Math.max(minimum, Math.min(rate, maximum)) +
      intercept;
    drives.push(drive);
    if (n + drive <= total) {
      const name = "extract" + n;
      if (existing.has(name)) return null;
      instants.push({ name, time: when(n + drive) });
    }
    if (next === n + 1) {
      const name = "catch" + next;
      if (existing.has(name)) return null;
      instants.push({ name, time });
      catches.push(time);
    }
  }
  instants.sort((a, b) => a.time - b.time);
  return {
    ...clock,
    route: { ...route, rowing: { offsets, catches, drives } },
    instants,
  };
}

/** Invert the same distance law sampleRoute reads, including timed arc knots. */
function atDistance(leg: IRoute.ILeg, d: number): number {
  const { profile, start, end, length } = leg;
  if (d <= 0) return start;
  if (d >= length) return end;
  if (profile.type === "cubic") {
    const { knots, distances } = profile;
    const i = routeIndex(distances, d, (v) => v);
    const f = (d - distances[i]!) / (distances[i + 1]! - distances[i]!);
    return start + (end - start) * (knots[i]! * (1 - f) + knots[i + 1]! * f);
  }
  const { initial, final, peak, ramp, brake } = profile;
  if (d < (initial + peak) * ramp / 2)
    return start +
      2 * d / (initial +
      Math.sqrt(initial ** 2 + 2 * d * (peak - initial) / ramp));
  const left = length - d;
  if (left < (final + peak) * brake / 2)
    return end -
      2 * left / (final +
      Math.sqrt(final ** 2 + 2 * left * (peak - final) / brake));
  return start + (d + (peak - initial) * ramp / 2) / peak;
}
