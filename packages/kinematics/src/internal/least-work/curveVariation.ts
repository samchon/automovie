import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveStretch } from "./ICurveStretch";

const { cubicRange } = AutoMovieGeometryCubicPieceOperations;

/**
 * Greatest length of one piece of a curve and of its first to fourth rate.
 *
 * Every component is bounded analytically from its endpoints and interior turning points.
 * First, second, third and constant/linear/quadratic value orders use direct closed-form
 * formulas without allocating range records. The length of all components is the root of
 * their squared bounds, which is exact where one component moves or all keep their proportion.
 * The fourth rate of a cubic is 0.
 *
 * @param includeValue When `false`, leaves index 0 at `0` for callers that only read rates.
 */
export function curveVariation(
  { coefficients, seconds }: ICurveStretch,
  includeValue: boolean = true,
): Float64Array {
  const length: number = coefficients.length;
  if (length === 4) {
    const c0: number = coefficients[0]!;
    const c1: number = coefficients[1]!;
    const c2: number = coefficients[2]!;
    const c3: number = coefficients[3]!;
    if (c1 === 0 && c2 === 0 && c3 === 0)
      return Float64Array.of(includeValue ? Math.abs(c0) : 0, 0, 0, 0, 0);
    const v0: number = includeValue ? valueMax(coefficients, 0, seconds, c0, c1, c2, c3) : 0;
    const v1: number = rateMax(seconds, c1, c2, c3);
    const a0: number = 2 * c2;
    const v2: number = Math.max(Math.abs(a0), Math.abs(a0 + 6 * c3 * seconds));
    const v3: number = Math.abs(6 * c3);
    return Float64Array.of(v0, v1, v2, v3, 0);
  }
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  let s3: number = 0;
  for (let offset: number = 0; offset < length; offset += 4) {
    const c0: number = coefficients[offset]!;
    const c1: number = coefficients[offset + 1]!;
    const c2: number = coefficients[offset + 2]!;
    const c3: number = coefficients[offset + 3]!;
    if (c1 === 0 && c2 === 0 && c3 === 0) {
      if (includeValue) s0 += c0 * c0;
      continue;
    }
    if (includeValue) {
      const v0: number = valueMax(coefficients, offset, seconds, c0, c1, c2, c3);
      s0 += v0 * v0;
    }
    const v1: number = rateMax(seconds, c1, c2, c3);
    s1 += v1 * v1;
    const a0: number = 2 * c2;
    const v2: number = Math.max(Math.abs(a0), Math.abs(a0 + 6 * c3 * seconds));
    s2 += v2 * v2;
    const third: number = 6 * c3;
    s3 += third * third;
  }
  return Float64Array.of(
    Math.sqrt(s0),
    Math.sqrt(s1),
    Math.sqrt(s2),
    Math.sqrt(s3),
    0,
  );
}

/** Exact max `|c0 + c1*t + c2*t^2 + c3*t^3|` on `[0, seconds]`, using closed forms up to degree 2. */
function valueMax(
  coefficients: Float64Array,
  offset: number,
  seconds: number,
  c0: number,
  c1: number,
  c2: number,
  c3: number,
): number {
  if (c3 === 0) {
    let best: number = Math.max(
      Math.abs(c0),
      Math.abs(c0 + seconds * (c1 + seconds * c2)),
    );
    if (seconds > 0 && c2 !== 0) {
      const u: number = -c1 / (2 * c2);
      if (u > 0 && u < seconds) {
        const val: number = Math.abs(c0 + u * (c1 + u * c2));
        if (val > best) best = val;
      }
    }
    return best;
  }
  const { least, greatest } = cubicRange(
    coefficients,
    offset,
    0,
    seconds,
    0,
  );
  return Math.max(Math.abs(least), Math.abs(greatest));
}

/** Exact max `|c1 + 2*c2*t + 3*c3*t^2|` on `[0, seconds]` via the single quadratic extremum. */
function rateMax(
  seconds: number,
  c1: number,
  c2: number,
  c3: number,
): number {
  const twoC2: number = 2 * c2;
  const threeC3: number = 3 * c3;
  let best: number = Math.max(
    Math.abs(c1),
    Math.abs(c1 + seconds * (twoC2 + seconds * threeC3)),
  );
  if (seconds > 0 && threeC3 !== 0) {
    const u: number = -c2 / threeC3;
    if (u > 0 && u < seconds) {
      const val: number = Math.abs(c1 + u * (twoC2 + u * threeC3));
      if (val > best) best = val;
    }
  }
  return best;
}
