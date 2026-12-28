import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITrackLimits } from "../approach-laying/ITrackLimits";
import { countPassed } from "../approach-laying/countPassed";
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
 * As for every span repair, the entire contact is checked on the result.
 */
export function easeContactGap(
  sum: IAutoMovieStagedCurve,
  limits: ITrackLimits,
  tolerance: number,
): IAutoMovieStagedCurve | null {
  if (limits.acceleration === Infinity) return null;
  const { times, coefficients: old } = sum;
  const parts: IAutoMovieStagedCurve[] = [];
  let kept = 0;
  for (let i = 0; i + 1 < times.length; ++i) {
    const start = times[i]!;
    const end = times[i + 1]!;
    const h = end - start;
    const at = 4 * i;
    const peak = Math.max(
      Math.abs(Cubic.cubicAcceleration(old, at, 0)),
      Math.abs(Cubic.cubicAcceleration(old, at, h)),
    );
    if (peak <= limits.acceleration) continue;
    // Evaluate the velocity difference and twice the excess area directly
    // from the polynomial to avoid cancellation over short solved gaps.
    const b = old[at + 2]!;
    const c = old[at + 3]!;
    const change = 2 * b + 3 * c * h;
    const excess = -c * h;
    const least = Math.abs(excess) + Math.sqrt(excess * excess + change * change);
    if (excess === 0 || !(least <= limits.acceleration)) return null;
    const first = Math.sign(excess) * least;
    const split = start + h * (1 + change / first) / 2;
    if (isOneSecond(start, split) || isOneSecond(split, end)) return null;
    const t = split - start;
    // Aim strictly inside the acceleration cap by a few binary64 ULPs when interior
    // headroom exists so neither endpoint acceleration nor later base re-addition
    // rounds above limits.acceleration.
    const target = Math.max(least, limits.acceleration * (1 - 64 * Number.EPSILON));
    const share = Math.min(1, (peak - target) / (peak - least));
    const coefficients = new Float64Array(8);
    coefficients[0] = old[at]!;
    coefficients[1] = old[at + 1]!;
    coefficients[2] = b + share * (first / 2 - b);
    coefficients[3] = (1 - share) * c;
    coefficients[4] = Cubic.cubicValue(coefficients, 0, t);
    coefficients[5] = Cubic.cubicRate(coefficients, 0, t);
    coefficients[6] = (1 - share) * (b + 3 * c * t) - share * first / 2;
    coefficients[7] = coefficients[3]!;
    const h2 = end - split;
    if (
      Math.abs(Cubic.cubicAcceleration(coefficients, 0, 0)) > limits.acceleration ||
      Math.abs(Cubic.cubicAcceleration(coefficients, 0, t)) > limits.acceleration ||
      Math.abs(Cubic.cubicAcceleration(coefficients, 4, 0)) > limits.acceleration ||
      Math.abs(Cubic.cubicAcceleration(coefficients, 4, h2)) > limits.acceleration
    )
      return null;
    keepThrough(i);
    parts.push({ ...sum, times: Float64Array.of(start, split, end), coefficients });
    kept = i + 1;
  }
  if (!parts.length) return null;
  keepThrough(times.length - 1);
  const curve = chainCurves(parts);
  return countPassed(curve, limits, tolerance) === 0 ? curve : null;

  function keepThrough(end: number): void {
    if (end > kept)
      parts.push({
        ...sum,
        times: times.subarray(kept, end + 1),
        coefficients: old.subarray(4 * kept, 4 * end),
      });
  }
}
