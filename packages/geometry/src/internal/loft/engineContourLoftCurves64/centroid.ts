import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { sumRemainder } from "../../scalar-arithmetic/sumRemainder";

/**
 * Average the samples within the rounding of their largest coordinate.
 *
 * Keeps the rounding of each partial sum, after Neumaier. Only an axis whose magnitudes
 * add up beyond binary64 is summed exactly.
 */
export function centroid(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const count: number = points.length;
  if (count === 0) throw new RangeError("A centroid requires a sample");
  const high: AutoMovieVector3Tuple = [0, 0, 0];
  const low: AutoMovieVector3Tuple = [0, 0, 0];
  const size: AutoMovieVector3Tuple = [0, 0, 0];
  for (const point of points)
    for (let k: number = 0; k < 3; ++k) {
      const value: number = point[k]!;
      const sum: number = high[k]! + value;
      low[k]! += sumRemainder(high[k]!, value, sum);
      high[k] = sum;
      size[k]! += Math.abs(value);
    }
  return [mean(0), mean(1), mean(2)];

  function mean(k: number): number {
    // A finite sum of magnitudes bounds every partial sum.
    return size[k] === Infinity
      ? exactMean(points, k)
      : (high[k]! + low[k]!) / count;
  }
}

/** Average one coordinate with a single rounding. */
function exactMean(points: readonly AutoMovieVector3Tuple[], k: number): number {
  let sum: bigint = 0n;
  let common: number = 0;
  for (const point of points) {
    if (point[k] === 0) continue;
    const { significand, exponent } = decomposeFiniteBinary64(point[k]!);
    const least: number = Math.min(common, exponent);
    sum = (sum << BigInt(common - least)) + (significand << BigInt(exponent - least));
    common = least;
  }
  const magnitude: number = roundDyadicQuotient(
    { significand: sum < 0n ? -sum : sum, exponent: common },
    { significand: BigInt(points.length), exponent: 0 },
  );
  return sum < 0n ? -magnitude : magnitude;
}
