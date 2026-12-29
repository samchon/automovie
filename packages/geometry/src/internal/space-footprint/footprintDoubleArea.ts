import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";

export function footprintDoubleArea<Key extends "y" | "z">(
  points: readonly Readonly<Record<"x" | Key, number>>[],
  second: Key,
): number {
  if (points.length < 3) return 0;
  let area: number = 0;
  let magnitude: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const a = points[index]!;
    const b = points[(index + 1) % points.length]!;
    const left: number = a.x * b[second];
    const right: number = b.x * a[second];
    magnitude += Math.abs(left) + Math.abs(right);
    if (magnitude === Infinity) break;
    area += left - right;
  }
  const error: number = (points.length + 2) *
    (Number.EPSILON * magnitude + Number.MIN_VALUE);
  if (Math.abs(area) > error) return area;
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
  if (sum === 0n) return 0;
  const magnitudeExact: number = roundDyadicQuotient(
    { significand: sum < 0n ? -sum : sum, exponent: -2148 },
    { significand: 1n, exponent: 0 },
  );
  return sum < 0n ? -magnitudeExact : magnitudeExact;
}
