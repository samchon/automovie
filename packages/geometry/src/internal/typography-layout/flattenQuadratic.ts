import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";

/** Subdivide uniformly and account for rounding the interior samples. */
export function flattenQuadratic(
  start: Readonly<AutoMovieVector2Tuple>,
  control: Readonly<AutoMovieVector2Tuple>,
  end: Readonly<AutoMovieVector2Tuple>,
  tolerance: number,
): AutoMovieVector2Tuple[] {
  if (tolerance <= 0)
    throw new Error(
      `Curve flattening tolerance must be positive, not ${tolerance}`,
    );
  // The second difference has coefficient sum four in absolute value.
  // Leave another factor of two for its Euclidean length.
  const largest: number = Math.max(
    Math.abs(start[0]), Math.abs(start[1]), Math.abs(control[0]),
    Math.abs(control[1]), Math.abs(end[0]), Math.abs(end[1]),
  );
  // Scaling the font units to metres may overflow a control coordinate.
  if (largest === Infinity) throw new RangeError("A scaled control point exceeds binary64 range.");
  const scale: number = largest > Number.MAX_VALUE / 8 ? 0.125 : 1;
  const bend: number = hypotBinary64(
    (start[0] * scale - control[0] * scale) + (end[0] * scale - control[0] * scale),
    (start[1] * scale - control[1] * scale) + (end[1] * scale - control[1] * scale),
  );
  // On n equal intervals the parameter-matched error peaks at bend / (4 n²).
  const steps: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bend / tolerance / (4 * scale))),
  );
  // Two differences and their sum perturb each component by at most
  // 8 eps times the largest coordinate. Allow another 24 eps for the
  // norm, the squared step count and the division, including underflow.
  const error: number = 32 * (Number.EPSILON * (largest * scale) + Number.MIN_VALUE);
  const budget: number = tolerance * scale;
  const previous: number = steps - 1;
  if (
    steps > 0xfffffffe ||
    (scale !== 1 && steps > 1) ||
    bend / (4 * steps * steps) + error >= budget ||
    (steps > 1 && bend / (4 * previous * previous) <= budget + error)
  )
    return exactChords(start, control, end, tolerance);
  const points: AutoMovieVector2Tuple[] = [[start[0], start[1]]];
  for (let step: number = 1; step < steps; ++step) {
    const t: number = step / steps;
    const u: number = 1 - t;
    points.push([
      u * u * start[0] + 2 * t * u * control[0] + t * t * end[0],
      u * u * start[1] + 2 * t * u * control[1] + t * t * end[1],
    ]);
  }
  points.push([end[0], end[1]]);
  return points;
}

/** Resolve both sides of an integer step boundary on the input dyadic grid. */
function exactChords(
  start: Readonly<AutoMovieVector2Tuple>,
  control: Readonly<AutoMovieVector2Tuple>,
  end: Readonly<AutoMovieVector2Tuple>,
  tolerance: number,
  reserved: boolean = false,
): AutoMovieVector2Tuple[] {
  const values = [...start, ...control, ...end, tolerance].map(decomposeFiniteBinary64);
  const exponent: number = Math.min(...values.map((part) =>
    part.significand === 0n ? Infinity : part.exponent,
  ));
  const grid: bigint[] = values.map((part) =>
    part.significand << BigInt(part.exponent - exponent),
  );
  const dx: bigint = grid[0]! - 2n * grid[2]! + grid[4]!;
  const dy: bigint = grid[1]! - 2n * grid[3]! + grid[5]!;
  const square: bigint = dx * dx + dy * dy;
  const bound: bigint = 16n * grid[6]! * grid[6]!;
  // n fails exactly when n^4 <= floor((square - 1) / bound).
  const count: bigint = square === 0n ? 1n : 1n + integerSqrt(integerSqrt((square - 1n) / bound));
  if (count > 0xfffffffen)
    throw new RangeError("The chord tolerance requires more points than an array can hold.");
  const points: AutoMovieVector2Tuple[] = [[start[0], start[1]]];
  const divisor = { significand: count * count, exponent: 0 };
  const allowance: bigint = 4n * divisor.significand * grid[6]!;
  for (let i: bigint = 1n; i < count; ++i) {
    const j: bigint = count - i;
    const a: bigint = j * j;
    const b: bigint = 2n * i * j;
    const c: bigint = i * i;
    let shift: bigint = 0n;
    let error: bigint = 0n;
    const point: AutoMovieVector2Tuple = [coordinate(0), coordinate(1)];
    // Every point of a linear chord inherits at most the largest
    // endpoint error. Compare the sum of the two coordinate residuals
    // and the analytic bend before rounding either length.
    if (!reserved && error !== 0n) {
      const room: bigint = (allowance << shift) - 4n * error;
      if (room < 0n || room * room < (square << (2n * shift))) {
        const largest: number = Math.max(
          Math.abs(start[0]), Math.abs(start[1]), Math.abs(control[0]),
          Math.abs(control[1]), Math.abs(end[0]), Math.abs(end[1]),
        );
        // Each correctly rounded coordinate is within one spacing of
        // the greatest control, since the Bernstein weights are convex.
        const budget: number = 2 * (Number.EPSILON * largest + Number.MIN_VALUE);
        if (budget >= tolerance || tolerance - budget <= Number.MIN_VALUE)
          throw new RangeError("The chord tolerance cannot cover rounding the curve samples.");
        return exactChords(start, control, end, adjacentFloat64(tolerance - budget, false), true);
      }
    }
    points.push(point);

    function coordinate(k: number): number {
      const value: bigint = a * grid[k]! + b * grid[k + 2]! + c * grid[k + 4]!;
      const magnitude: number = roundDyadicQuotient({
        significand: value < 0n ? -value : value,
        exponent,
      }, divisor);
      if (!reserved && value !== 0n) {
        const rounded = decomposeFiniteBinary64(magnitude);
        const finer: bigint = BigInt(Math.max(0, exponent - rounded.exponent));
        if (finer > shift) {
          error <<= finer - shift;
          shift = finer;
        }
        const residual: bigint = ((value < 0n ? -value : value) << shift) -
          ((rounded.significand * divisor.significand) << (BigInt(rounded.exponent - exponent) + shift));
        error += residual < 0n ? -residual : residual;
      }
      return value < 0n ? -magnitude : magnitude;
    }
  }
  points.push([end[0], end[1]]);
  return points;
}
