import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieProceduralPattern,
} from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";

/** Round the barycentric numerator only after the two terms cancel. */
export function exactRampValue(
  a: IAutoMovieProceduralPattern.IRampKey,
  b: IAutoMovieProceduralPattern.IRampKey,
  x: number,
): number {
  const left: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(a.at);
  const right: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(b.at);
  const point: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(x);
  const low: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(a.value);
  const high: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(b.value);
  const horizontal: number = Math.min(left.exponent, right.exponent, point.exponent);
  const vertical: number = Math.min(low.exponent, high.exponent);
  function units(value: IAutoMovieBinary64Dyadic, exponent: number): bigint {
    return value.significand << BigInt(value.exponent - exponent);
  }
  const start: bigint = units(left, horizontal);
  const end: bigint = units(right, horizontal);
  const at: bigint = units(point, horizontal);
  const numerator: bigint =
    (end - at) * units(low, vertical) + (at - start) * units(high, vertical);
  const magnitude: number = roundDyadicQuotient(
    { significand: numerator < 0n ? -numerator : numerator, exponent: vertical },
    { significand: end - start, exponent: 0 },
  );
  return numerator < 0n ? -magnitude : magnitude;
}
