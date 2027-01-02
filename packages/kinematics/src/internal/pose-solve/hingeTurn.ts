import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find the shortest allowed turn that gives a two-link chain its requested reach.
 *
 * For unit link directions u and v and unit hinge axis k, rotating v by t gives
 * u·R(t)v = (u·k)(v·k) + a cos(t) + b sin(t). The axial term matters at offset
 * sites. The two roots can lie on opposite sides of a stop even when the local
 * derivative points out of range. Angles and the room about this pose are in radians.
 *
 * @param sameBend Only seed an already posed hinge on its current side of extension.
 * @reference [Elias and Wen](https://arxiv.org/abs/2211.05737) subproblem 3, circle and sphere intersection.
 */
export function hingeTurn(
  upper: IAutoMovieVector3,
  lower: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  first: number,
  second: number,
  reach: number,
  least: number,
  most: number,
  tolerance: number,
  sameBend = false,
): number {
  const u: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(upper, 1 / first);
  const v: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(lower, 1 / second);
  const axial: number = AutoMovieGeometryVector3.dot(u, axis) * AutoMovieGeometryVector3.dot(v, axis);
  const a: number = AutoMovieGeometryVector3.dot(u, v) - axial;
  const b: number = AutoMovieGeometryVector3.dot(u, AutoMovieGeometryVector3.cross(axis, v));
  const radius: number = Math.sqrt(a * a + b * b);
  const long: number = Math.max(first, second);
  const short: number = Math.min(first, second);
  // Squared reach varies by 4 * first * second * radius over a full circle.
  // When that fits inside one squared distance tolerance, keep the current turn.
  if (4 * radius <= (tolerance / long) * (tolerance / short)) return 0;

  // Factor the cosine rule so no squared link length or length product is needed.
  const wanted: number =
    0.5 * (((reach -
      long) /
      short) * (reach / long +
      1) -
      short / long) -
      axial;
  const phase: number = AutoMovieGeometryMath.atan2(b, a);
  // A target beyond the circle gives its nearest stationary point.
  // At full extension the two roots coincide. The normalised dot
  // product can leave a spurious bend even at exactly the sum of the
  // lengths. Test the geometric upper bound before taking the inverse.
  const arc: number = reach >= first + second
    ? 0
    : AutoMovieGeometryMath.acos(Math.min(1, Math.max(-1, wanted / radius)));
  const period: number = 2 * Math.PI;
  let best: number | null = null;
  for (const root of [phase + arc, phase - arc]) {
    // The sign of the reach derivative identifies the two branches,
    // including a solution wrapped through the end of a full turn.
    if (sameBend && b !== 0 && arc > 0 && arc < Math.PI &&
      (root - phase) * b > 0) continue;
    // The current pose lies in the room. Only the first lift to each side can be nearest.
    // Each lift is taken from the root itself, since adding and taking back a period loses bits.
    for (const turn of [root, root + period, root - period]) {
      if (turn < least || turn > most) continue;
      if (
        best === null ||
        Math.abs(turn) < Math.abs(best) ||
        (Math.abs(turn) === Math.abs(best) &&
          (most >= -least ? turn > best : turn < best))
      )
        best = turn;
    }
  }
  if (best !== null) return best;
  if (sameBend) return 0;

  // With neither root in range, the nearest attainable reach is at a stop.
  const miss = (turn: number): number =>
    Math.abs(a * AutoMovieGeometryMath.cos(turn) + b * AutoMovieGeometryMath.sin(turn) - wanted);
  const left: number = miss(least);
  const right: number = miss(most);
  return left < right || (left === right && -least < most) ? least : most;
}
