import type { IMassPoint } from "./IMassPoint";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";

/**
 * First change of height, vertical speed or pressure that needs a new
 * lean. On a short cubic a sub-tolerance rise can remove most of the
 * normal force even with identical endpoint speeds.
 *
 * @param ground Mean contact height in level axes, or null off a lean.
 */
export function changedLift(
  times: readonly number[],
  prior: IMassTrack,
  next: IMassTrack,
  { fall, tolerance }: Pick<IMassWorld, "fall" | "tolerance">,
  ground: (second: number, last: boolean) => number | null,
): number | undefined {
  const rateLimit = 0.1 * Math.sqrt(tolerance * fall);
  const changed = (a: IMassPoint, b: IMassPoint): boolean =>
    Math.abs(a.place.y - b.place.y) > tolerance || Math.abs(a.rate.y - b.rate.y) > rateLimit;
  for (let i = 1; i < times.length; ++i) {
    const t0 = times[i - 1]!;
    const t1 = times[i]!;
    const a = prior.read(t0, "right");
    const b = next.read(t0, "right");
    if (changed(a, b)) return t0;
    const c = prior.read(t1, "left");
    const d = next.read(t1, "left");
    if (changed(c, d)) return t1;
    // The difference between two cubics with the same displacement
    // and the same endpoint rates is a translation.
    if (a.rate.y === b.rate.y && c.rate.y === d.rate.y &&
        a.place.y - b.place.y === c.place.y - d.place.y) continue;
    const mid = t0 + (t1 - t0) / 2;
    if (!(t0 < mid && mid < t1)) {
      // Different rates or displacements can hide a lift change. There is
      // no interior reading to recover the two accelerations on this clock.
      if (ground(t0, false) !== null) return t0;
      continue;
    }
    const before = prior.read(mid, "right").rate;
    const now = next.read(mid, "right").rate;
    // The two velocity secants give accelerations at the centres of
    // the half intervals. Recover either endpoint on the actual clock.
    const acceleration = (u: number, v: number, w: number, last: boolean): number => {
      const left = (v - u) / (mid - t0);
      const right = (w - v) / (t1 - mid);
      return last
        ? right + (right - left) * (t1 - mid) / (t1 - t0)
        : left - (right - left) * (mid - t0) / (t1 - t0);
    };
    for (const last of [false, true]) {
      const initial = fall + acceleration(a.rate.y, before.y, c.rate.y, last);
      const actual = fall + acceleration(b.rate.y, now.y, d.rate.y, last);
      if (initial === actual) continue;
      const second = last ? t1 : t0;
      const level = ground(second, last);
      if (level === null) continue;
      if ((initial > 0) !== (actual > 0)) return second;
      if (actual <= 0) continue;
      const x = acceleration(b.rate.x, now.x, d.rate.x, last);
      const z = acceleration(b.rate.z, now.z, d.rate.z, last);
      // For fixed horizontal acceleration the pressure offset is h a / L.
      const height = (last ? d : b).place.y - level;
      if (Math.sqrt(x * x + z * z) * Math.abs(height * (actual - initial)) >
          tolerance * initial * actual) return second;
    }
  }
  return undefined;
}
