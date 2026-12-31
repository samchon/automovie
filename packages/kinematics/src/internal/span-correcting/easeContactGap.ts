import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITrackLimits } from "../approach-laying/ITrackLimits";
import { chainCurves } from "../curve-writing/chainCurves";
import { isOneSecond } from "../curve-writing/isOneSecond";

/**
 * Lower an excessive endpoint acceleration without changing either solved
 * position or velocity. Between those states a pair of opposite constant
 * accelerations reaches the greatest displacement for a given peak. Its
 * switch is fixed by the velocity difference. Equating the remaining area
 * under velocity to the displacement beyond the trapezoid gives
 * A^2 - 4 |area| A / h^2 - (change / h)^2 = 0.
 *
 * Blend just enough of that path into each excessive cubic to meet the
 * bound. Keep all earlier knots and their one-sided tangents unchanged.
 * Pieces already within `countPassed`'s `2^-30` curve-rounding slack are
 * left intact so `+1/+2 ULP` rounding never triggers a split or extra
 * endpoint checks; only repaired segments and any remaining range/speed
 * bounds are verified without repeating the acceleration scan.
 */
export function easeContactGap(
  sum: IAutoMovieStagedCurve,
  limits: ITrackLimits,
  tolerance: number,
): IAutoMovieStagedCurve | null {
  if (limits.acceleration === Infinity) return null;
  const { times, coefficients: old } = sum;
  const count: number = times.length - 1;
  const accelCap: number = limits.acceleration * WITHIN;
  const speedCap: number = limits.speed * WITHIN;
  const checkSpeed: boolean = limits.speed < Infinity;
  const checkRange: boolean = limits.least > -Infinity || limits.most < Infinity;
  const lowBound: number = limits.least - tolerance;
  const highBound: number = limits.most + tolerance;
  const fitsPiece = (coeffs: Float64Array, at: number, duration: number): boolean => {
    if (checkSpeed) {
      const rate = AutoMovieGeometryCubicPieceOperations.cubicRange(coeffs, at, 0, duration, 1);
      if (Math.max(-rate.least, rate.greatest) > speedCap) return false;
    }
    if (checkRange) {
      const value = AutoMovieGeometryCubicPieceOperations.cubicRange(coeffs, at, 0, duration);
      if (value.least < lowBound || value.greatest > highBound) return false;
    }
    return true;
  };
  const parts: IAutoMovieStagedCurve[] = [];
  const untouched: number[] | null = checkSpeed || checkRange ? [] : null;
  let kept = 0;
  let start = times[0]!;
  for (let i = 0; i < count; ++i) {
    const end = times[i + 1]!;
    const h = end - start;
    const at = 4 * i;
    const b = old[at + 2]!;
    const c = old[at + 3]!;
    const a0 = 2 * b;
    const a1 = a0 + 6 * c * h;
    const peak = Math.max(Math.abs(a0), Math.abs(a1));
    if (peak <= accelCap) {
      if (untouched !== null) untouched.push(i);
      start = end;
      continue;
    }
    // Evaluate the velocity difference and twice the excess area directly
    // from the polynomial to avoid cancellation over short solved gaps.
    const change = 2 * b + 3 * c * h;
    const excess = -c * h;
    const least = Math.abs(excess) + Math.sqrt(excess * excess + change * change);
    if (excess === 0 || least > accelCap) return null;
    const first = Math.sign(excess) * least;
    const split = start + h * (1 + change / first) / 2;
    if (isOneSecond(start, split) || isOneSecond(split, end)) return null;
    const t = split - start;
    const share = peak > least
      ? Math.min(1, Math.max(0, (peak - limits.acceleration) / (peak - least)))
      : 1;
    const coefficients = new Float64Array(8);
    coefficients[0] = old[at]!;
    coefficients[1] = old[at + 1]!;
    coefficients[2] = b + share * (first / 2 - b);
    coefficients[3] = (1 - share) * c;
    coefficients[4] = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 0, t);
    coefficients[5] = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 0, t);
    coefficients[6] = (1 - share) * (b + 3 * c * t) - share * first / 2;
    coefficients[7] = coefficients[3]!;
    if (!fitsPiece(coefficients, 0, t) || !fitsPiece(coefficients, 4, end - split))
      return null;
    keepThrough(i);
    parts.push({ ...sum, times: Float64Array.of(start, split, end), coefficients });
    kept = i + 1;
    start = end;
  }
  if (!parts.length) return null;
  if (untouched !== null) {
    for (let k = 0; k < untouched.length; ++k) {
      const i = untouched[k]!;
      if (!fitsPiece(old, 4 * i, times[i + 1]! - times[i]!)) return null;
    }
  }
  keepThrough(count);
  return parts.length === 1 ? parts[0]! : chainCurves(parts);

  function keepThrough(end: number): void {
    if (end > kept)
      parts.push({
        ...sum,
        times: times.subarray(kept, end + 1),
        coefficients: old.subarray(4 * kept, 4 * end),
      });
  }
}

/** Rounding slack on speed and acceleration checks, matching countPassed. */
const WITHIN: number = 1 + AutoMovieGeometryMath.pow(2, -30);
