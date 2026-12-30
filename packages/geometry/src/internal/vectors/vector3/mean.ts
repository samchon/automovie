import type { IAutoMovieBinary64Dyadic, IAutoMovieVector3 } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/** Average at least one point with equal weights. */
export function mean(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
    z += point.z;
  }
  const share: number = 1 / points.length;
  // Recover only overflowing coordinate sums, retaining even subnormal residuals.
  return {
    x: overflowsBinary64(x) ? exactMean(points, "x") : x * share,
    y: overflowsBinary64(y) ? exactMean(points, "y") : y * share,
    z: overflowsBinary64(z) ? exactMean(points, "z") : z * share,
  };
}

/** Accumulate in units of the smallest subnormal before rounding once. */
function exactMean(
  points: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): number {
  let sum: bigint = 0n;
  for (const point of points) {
    const term: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point[axis]);
    sum += term.significand << BigInt(term.exponent + 1074);
  }
  const magnitude: number = roundDyadicQuotient(
    { significand: sum < 0n ? -sum : sum, exponent: -1074 },
    { significand: BigInt(points.length), exponent: 0 },
  );
  return sum < 0n ? -magnitude : magnitude;
}
