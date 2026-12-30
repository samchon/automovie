import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";

/** Average the samples without rounding a partial sum or its reciprocal. */
export function centroid(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  if (points.length === 0) throw new RangeError("A centroid requires a sample");
  const sums = [0n, 0n, 0n];
  const exponents = [0, 0, 0];
  for (const point of points)
    for (let k = 0; k < 3; ++k) {
      if (point[k] === 0) continue;
      const { significand, exponent } = decomposeFiniteBinary64(point[k]!);
      const previous = exponents[k]!;
      const common = Math.min(previous, exponent);
      sums[k] = (sums[k]! << BigInt(previous - common)) + (significand << BigInt(exponent - common));
      exponents[k] = common;
    }
  const divisor = { significand: BigInt(points.length), exponent: 0 };
  return [mean(0), mean(1), mean(2)];

  function mean(k: number): number {
    const value = sums[k]!;
    const magnitude = roundDyadicQuotient(
      { significand: value < 0n ? -value : value, exponent: exponents[k]! },
      divisor,
    );
    return value < 0n ? -magnitude : magnitude;
  }
}
