import type { IAutoMovieAffordanceCoupling, IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, cross, dot, length, scale, subtract } from "../vectors/vector3";

/**
 * Intersect the limb tip's circle with a sphere about the moving nock.
 * Choose the branch through the resting tip, then bound the line between
 * knots by its endpoint chord and the circular arc's interpolation error.
 */
export function lineTransmission(
  axis: IAutoMovieVector3, arm: IAutoMovieVector3, start: IAutoMovieVector3,
  direction: IAutoMovieVector3, travel: number, radius: number, stated?: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const axial = scale(axis, dot(axis, arm));
  const u = subtract(arm, axial);
  const v = cross(axis, u);
  const r = length(u);
  const base = subtract(start, axial);
  const rest = subtract(start, arm);
  const span = length(rest);
  const target = stated ?? span;
  const sign = Math.sign(dot(v, base));
  if (!(sign && r > 0 && travel > 0 && target > 0 && Math.abs(target - span) < radius))
    throw new RangeError("A taut line needs a distinct resting branch");
  const rows: IAutoMovieAffordanceCoupling.IPoint[] = [{ leader: 0, follower: 0 }];
  const initial = dot(u, base);
  const rise = dot(direction, base);
  append(0, 0, rest, travel, turn(travel));
  return rows;

  function turn(at: number): number {
    const q = addScaled(base, direction, at);
    const a = dot(u, q);
    const b = dot(v, q);
    const ratio = (initial + at * (rise + at / 2)) / Math.hypot(a, b);
    if (!(Math.abs(ratio) <= 1)) throw new RangeError("A line cannot reach its moving endpoint");
    const angle = Math.atan2(b, a) - sign * Math.acos(ratio);
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function append(lo: number, a: number, left: IAutoMovieVector3, hi: number, b: number): IAutoMovieVector3 {
    const right = addScaled(addScaled(addScaled(base, direction, hi), u, -Math.cos(b)), v, -Math.sin(b));
    const chord = subtract(right, left);
    const square = dot(chord, chord);
    const t = square ? Math.min(1, Math.max(0, -dot(chord, left) / square)) : 0;
    const near = length(addScaled(left, chord, t));
    const far = Math.max(length(left), length(right));
    // The second derivative of the line vector in local interval time is
    // bounded by r * (b-a)^2. The linear nock contributes no curvature.
    const error = r * (b - a) ** 2 / 8;
    if (near - error >= target - radius && far + error <= target + radius) {
      rows.push({ leader: hi, follower: b * (180 / Math.PI) });
      return right;
    }
    const mid = lo + (hi - lo) / 2;
    if (!(mid > lo && mid < hi) || Math.abs(length(right) - target) >= radius)
      throw new RangeError("Cannot certify the line length to its radius");
    const angle = turn(mid);
    const half = append(lo, a, left, mid, angle);
    return append(mid, angle, half, hi, b);
  }
}
