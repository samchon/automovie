import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";

/** Signed twice-area in units of the square of the smallest binary64. */
export function footprintAreaUnits<Key extends "y" | "z">(
  points: readonly Readonly<Record<"x" | Key, number>>[],
  second: Key,
): bigint {
  if (points.length < 3) return 0n;
  let sum: bigint = 0n;
  let x: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(points[points.length - 1]!.x);
  let y: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(points[points.length - 1]![second]);
  for (const point of points) {
    const nx: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point.x);
    const ny: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point[second]);
    sum += (x.significand * ny.significand) << BigInt(x.exponent + ny.exponent + 2148);
    sum -= (y.significand * nx.significand) << BigInt(y.exponent + nx.exponent + 2148);
    x = nx;
    y = ny;
  }
  return sum;
}
