import type { IAutoMovieMotionProfile as Profile } from "@automovie/interface";

import { prepareJerkMove } from "../path-timing/prepareJerkMove";
import type { IEntityClock } from "./IEntityClock";

export function prepareMove(
  profile: Profile,
  offset: number,
): IEntityClock.IMove | null {
  if (profile.type === "pendulum") return null;
  const { from, to, type } = profile;
  const start = profile.start + offset;
  const distance = Math.abs(to - from);
  if (![start, distance].every(Number.isFinite)) return null;
  if (type === "minimum-jerk" || type === "linear") {
    const end = profile.end + offset;
    return end > start && Number.isFinite(end)
      ? { start, end, from, to, shape: { type } }
      : null;
  }
  if (type === "damped") return profile.frequency > 0 && Number.isFinite(profile.frequency)
    ? { start, end: Infinity, from, to, shape: { type, frequency: profile.frequency } } : null;
  if (!(profile.rate > 0 && Number.isFinite(profile.rate))) return null;
  if (type === "braked") {
    const end = start + 2 * (distance / profile.rate);
    return Number.isFinite(end) && (distance === 0 || end > start)
      ? { start, end, from, to, shape: { type } }
      : null;
  }
  if (type === "jerk-limited") {
    const result = prepareJerkMove(profile);
    return result.success && Number.isFinite(start + result.value.duration) &&
      (distance === 0 || start + result.value.duration > start) ? { start, end: start + result.value.duration, from, to,
      shape: { type, profile: result.value } } : null;
  }
  // Ruckig 14c9814f position_second_step1.cpp:11-61, zero endpoint rates.
  const { acceleration } = profile;
  if (!(acceleration > 0 && Number.isFinite(acceleration))) return null;
  const peak = Math.min(
    profile.rate,
    Math.sqrt(distance) * Math.sqrt(acceleration),
  );
  const ramp = peak / acceleration;
  const end = distance === 0 ? start : start + ramp + distance / peak;
  return Number.isFinite(end) && (distance === 0 || (peak > 0 && ramp > 0 && end > start))
    ? { start, end, from, to, shape: { type, ramp, peak } }
    : null;
}
