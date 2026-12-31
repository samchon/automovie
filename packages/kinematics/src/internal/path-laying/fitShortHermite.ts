import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IWayPart } from "./IWayPart";
import { boundsShortHermite } from "./boundsShortHermite";

/**
 * A cubic in unit time can be finite when its third coefficient in the way's
 * clock is not. Fit two quadratics per interval, matching the positions and
 * rates at both ends and sharing one rate at the middle. The area under their
 * two linear rates determines that middle rate.
 *
 * The difference on either half is cubic. Its four Bernstein controls follow
 * from the endpoint errors in place and rate. Their convex hull bounds the
 * error throughout the half, including between all the inserted knots.
 *
 * @param work Charged an attempt for each division, and the numbers of each interval before it is fitted.
 */
export function fitShortHermite(
  start: number,
  end: number,
  from: readonly number[],
  first: readonly number[],
  to: readonly number[],
  last: readonly number[],
  tolerance: number,
  work?: IAutoMovieWorkObserver,
): IWayPart | null {
  const span: number = end - start;
  if (span <= 0) return null;
  const width: number = from.length;
  const unit = new Float64Array(4 * width);
  for (let c = 0; c < width; ++c) {
    // Leave room for the Hermite sums and their first two derivatives.
    if (Math.max(Math.abs(from[c]!), Math.abs(to[c]!), Math.abs(first[c]! * span),
      Math.abs(last[c]! * span)) > Number.MAX_VALUE / 64) return null;
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(unit, 4 * c, 1, from[c]!, first[c]! * span, to[c]!, last[c]! * span);
  }
  const allowance = AutoMovieGeometryMath.adjacentFloat64(tolerance / AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(width), true), false);
  for (let count: number = 1; count * 2 <= MOST_PIECES; count *= 2) {
    work?.debit("attempts");
    const times: number[] = [start];
    const coefficients: number[] = [];
    let fits: boolean = true;
    for (let i = 0; i < count && fits; ++i) {
      work?.debit("operations", 8 * width);
      const a: number = times.at(-1)!;
      const b: number = i + 1 === count ? end : start + span * ((i + 1) / count);
      const middle: number = a + (b - a) / 2;
      if (a >= middle || middle >= b) return null;
      const left: number = middle - a;
      const right: number = b - middle;
      const next: number[] = [];
      for (let c = 0; c < width; ++c) {
        const value = (at: number): number => AutoMovieGeometryCubicPieceOperations.cubicValue(unit, 4 * c, (at - start) / span);
        const rate = (at: number): number => AutoMovieGeometryCubicPieceOperations.cubicRate(unit, 4 * c, (at - start) / span) / span;
        const x: number = i === 0 ? from[c]! : value(a);
        const y: number = b === end ? to[c]! : value(b);
        const u: number = i === 0 ? first[c]! : rate(a);
        const v: number = b === end ? last[c]! : rate(b);
        // Do not combine two velocities that overflowed on division by the span.
        if (AutoMovieGeometryMath.overflowsBinary64(u) || AutoMovieGeometryMath.overflowsBinary64(v)) return null;
        const shared: number = (2 * (y - x) - left * u - right * v) / (b - a);
        if (AutoMovieGeometryMath.overflowsBinary64(shared)) return null;
        const before: number = (shared - u) / (2 * left);
        const after: number = (v - shared) / (2 * right);
        // The reader doubles the quadratic coefficient to recover acceleration.
        if (AutoMovieGeometryMath.overflowsBinary64(2 * before) || AutoMovieGeometryMath.overflowsBinary64(2 * after)) return null;
        const at: number = x + left * (u + left * before);
        const ahead: number = v - 2 * right * after;
        if (AutoMovieGeometryMath.overflowsBinary64(at) || AutoMovieGeometryMath.overflowsBinary64(ahead)) return null;
        coefficients.push(x, u, before, 0);
        next.push(at, ahead, after, 0);
        for (const [begin, finish, p, q, r] of [[a, middle, x, u, before], [middle, b, at, ahead, after]] as const)
          fits &&= boundsShortHermite(start, end, from[c]!, first[c]!, to[c]!, last[c]!,
            begin, finish, p, q, r, allowance);
      }
      coefficients.push(...next);
      times.push(middle, b);
    }
    if (fits) return { times, coefficients };
  }
  return null;
}

/** Same per-stretch fitting budget as fitExact. Exhaustion leaves the way undecided. */
const MOST_PIECES = 4096;
