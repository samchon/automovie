import { cbrtBinary64 } from "../binary64/binary64Operations/cbrtBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IPathSpan } from "./IPathSpan";

/**
 * The parameters whose chords stand for a span when its length is measured.
 *
 * A chord over a step `h` leaves a cubic curve by at most `h² / 8` times the greatest
 * second derivative on that sub-span. Because `p''(t) = 2*quadratic + 6*cubic*t` is
 * affine in `t`, its Euclidean norm is convex on every sub-span `[a, b]` and attains
 * its maximum at an endpoint `a` or `b`. Constant-curvature spans use exact uniform steps,
 * while varying-curvature cubics march adaptively to cut redundant chords without
 * exceeding `deviation`.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): summing the chords of equal steps along the edge of a pattern
 * @param deviation Farthest a chord may stand from its curve, metres. Omitted, the
 *   position refinement of a film.
 * @returns The parameters with both ends, or null when an array cannot hold them.
 */
export function arcParameters(
  span: IPathSpan,
  deviation: number = DRAWN_DEVIATION,
): readonly number[] | null {
  const s0x: number = 2 * span.quadratic.x;
  const s0y: number = 2 * span.quadratic.y;
  const s0z: number = 2 * span.quadratic.z;
  const s1x: number = 6 * span.cubic.x;
  const s1y: number = 6 * span.cubic.y;
  const s1z: number = 6 * span.cubic.z;
  const bend0: number = Math.sqrt(s0x * s0x + s0y * s0y + s0z * s0z);
  const e1x: number = s0x + s1x;
  const e1y: number = s0y + s1y;
  const e1z: number = s0z + s1z;
  const bend1: number = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
  const bend: number = Math.max(bend0, bend1);
  const limit8: number = 8 * deviation;
  const uniformSteps: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bend / limit8)),
  );
  // An array has at most 2^32 - 1 entries.
  if (!(uniformSteps < 0xffff_ffff)) return null;
  const slopeMag: number = Math.sqrt(s1x * s1x + s1y * s1y + s1z * s1z);
  if (uniformSteps <= 2 || slopeMag <= 1e-12 * bend) {
    return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
  }

  // Adaptive marching along convex |p''(t)|: certified h^2 * max(|p''(t)|, |p''(t+h)|) <= 8*deviation.
  const bendAt = (t: number): number => {
    const x: number = s0x + s1x * t;
    const y: number = s0y + s1y * t;
    const z: number = s0z + s1z * t;
    return Math.sqrt(x * x + y * y + z * z);
  };
  const knots: number[] = [0];
  let t: number = 0;
  let curBend: number = bend0;
  while (t < 1) {
    const rem: number = 1 - t;
    let dt: number = curBend > 0
      ? Math.sqrt(limit8 / curBend)
      : cbrtBinary64(limit8 / slopeMag);
    if (dt >= rem) {
      dt = rem;
    }
    let nextT: number = dt === rem ? 1 : t + dt;
    let nextBend: number = nextT === 1 ? bend1 : bendAt(nextT);
    // Because |p''(t)| is convex on [t, nextT], shrinking dt can only decrease or preserve the endpoint bound.
    for (let fix: number = 0; fix < 4; ++fix) {
      const peak: number = Math.max(curBend, nextBend);
      if (dt * dt * peak <= limit8 * (1 + 1e-12)) break;
      dt = Math.min(dt, Math.sqrt(limit8 / peak) * (1 - 1e-12));
      nextT = t + dt;
      if (nextT >= 1 || 1 - nextT <= 1e-12) {
        nextT = 1;
        dt = rem;
        nextBend = bend1;
        break;
      }
      nextBend = bendAt(nextT);
    }
    if (nextT <= t || knots.length >= uniformSteps) {
      return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
    }
    knots.push(nextT);
    t = nextT;
    curBend = nextBend;
  }
  return knots;
}
