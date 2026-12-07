import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";

/** Convert a finite binary64 value to its exact fraction. */
export function toMotionKeyFraction(value: number): IMotionKeyFraction {
  const { significand, exponent }: IAutoMovieBinary64Dyadic =
    decomposeFiniteBinary64(value);
  return exponent >= 0
    ? makeMotionKeyFraction(significand << BigInt(exponent))
    : makeMotionKeyFraction(significand, 1n << BigInt(-exponent));
}
