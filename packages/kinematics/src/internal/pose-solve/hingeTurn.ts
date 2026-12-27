import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Find the shortest allowed turn that gives a two-link chain its requested reach.
 *
 * For unit link directions u and v and unit hinge axis k, rotating v by t gives
 * u·R(t)v = (u·k)(v·k) + a cos(t) + b sin(t). The axial term matters at offset
 * sites. The two roots can lie on opposite sides of a stop even when the local
 * derivative points out of range. Angles and the room about this pose are in radians.
 *
 * @reference [Elias and Wen](https://arxiv.org/abs/2211.05737) subproblem 3, circle and sphere intersection.
 */
export function hingeTurn(
  upper: Vector,
  lower: Vector,
  axis: Vector,
  first: number,
  second: number,
  reach: number,
  least: number,
  most: number,
  tolerance: number,
): number {
  const u: Vector = V.scale(upper, 1 / first);
  const v: Vector = V.scale(lower, 1 / second);
  const axial: number = V.dot(u, axis) * V.dot(v, axis);
  const a: number = V.dot(u, v) - axial;
  const b: number = V.dot(u, V.cross(axis, v));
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
  const phase: number = M.atan2(b, a);
  // A target beyond the circle gives its nearest stationary point.
  const arc: number = M.acos(Math.min(1, Math.max(-1, wanted / radius)));
  const period: number = 2 * Math.PI;
  let best: number | null = null;
  for (const root of [phase + arc, phase - arc]) {
    // The current pose lies in the room. Only the first lift to each side can be nearest.
    const positive: number = root < 0 ? root + period : root;
    for (const turn of [positive, positive - period]) {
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

  // With neither root in range, the nearest attainable reach is at a stop.
  const miss = (turn: number): number =>
    Math.abs(a * M.cos(turn) + b * M.sin(turn) - wanted);
  const left: number = miss(least);
  const right: number = miss(most);
  return left < right || (left === right && -least < most) ? least : most;
}
