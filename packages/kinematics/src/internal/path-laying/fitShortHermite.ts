import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { IWayPart } from "./IWayPart";

/**
 * A cubic in unit time can be finite when its third coefficient in the way's
 * clock is not. Fit two quadratics per interval, matching the positions and
 * rates at both ends and sharing one rate at the middle. The area under their
 * two linear rates determines that middle rate.
 *
 * The difference on either half is cubic. Its four Bernstein controls follow
 * from the endpoint errors in place and rate. Their convex hull bounds the
 * error throughout the half, including between all the inserted knots.
 */
export function fitShortHermite(
  start: number,
  end: number,
  from: readonly number[],
  first: readonly number[],
  to: readonly number[],
  last: readonly number[],
  tolerance: number,
): IWayPart | null {
  const span: number = end - start;
  if (!(span > 0)) return null;
  const width: number = from.length;
  const unit = new Float64Array(4 * width);
  for (let c = 0; c < width; ++c)
    Cubic.writeCubicPiece(unit, 4 * c, 1, from[c]!, first[c]! * span, to[c]!, last[c]! * span);
  if (!unit.every(Number.isFinite)) return null;
  const allowance: number = tolerance / Math.sqrt(width);
  for (let count: number = 1; count * 2 <= MOST_PIECES; count *= 2) {
    const times: number[] = [start];
    const coefficients: number[] = [];
    let fits: boolean = true;
    for (let i = 0; i < count && fits; ++i) {
      const a: number = times.at(-1)!;
      const b: number = i + 1 === count ? end : start + span * ((i + 1) / count);
      const middle: number = a + (b - a) / 2;
      if (!(a < middle && middle < b)) return null;
      const left: number = middle - a;
      const right: number = b - middle;
      const next: number[] = [];
      for (let c = 0; c < width; ++c) {
        const value = (at: number): number => Cubic.cubicValue(unit, 4 * c, (at - start) / span);
        const rate = (at: number): number => Cubic.cubicRate(unit, 4 * c, (at - start) / span) / span;
        const x: number = i === 0 ? from[c]! : value(a);
        const y: number = b === end ? to[c]! : value(b);
        const u: number = i === 0 ? first[c]! : rate(a);
        const v: number = b === end ? last[c]! : rate(b);
        const shared: number = (2 * (y - x) - left * u - right * v) / (b - a);
        const before: number = (shared - u) / (2 * left);
        const after: number = (v - shared) / (2 * right);
        const at: number = x + left * (u + left * before);
        const ahead: number = v - 2 * right * after;
        if (!Number.isFinite(2 * before) || !Number.isFinite(2 * after)) return null;
        coefficients.push(x, u, before, 0);
        next.push(at, ahead, after, 0);
        for (const [t, h, p, q, r] of [[a, left, x, u, before], [middle, right, at, ahead, after]] as const) {
          const low: number = p - value(t);
          const high: number = p + h * (q + h * r) - value(t + h);
          fits &&= Math.max(
            Math.abs(low), Math.abs(low + h * (q - rate(t)) / 3),
            Math.abs(high), Math.abs(high - h * (q + 2 * h * r - rate(t + h)) / 3),
          ) <= allowance;
        }
      }
      coefficients.push(...next);
      times.push(middle, b);
    }
    if (fits) return { times, coefficients };
  }
  return null;
}

/** Same per-stretch fitting budget as fitPlaces. Exhaustion leaves the way undecided. */
const MOST_PIECES = 4096;
