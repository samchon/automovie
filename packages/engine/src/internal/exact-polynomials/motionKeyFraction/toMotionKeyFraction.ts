import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { MOTION_KEY_ZERO } from "./MOTION_KEY_ZERO";

/** Convert a finite binary64 value to its exact fraction. */
export function toMotionKeyFraction(value: number): IMotionKeyFraction {
  if (value === 0) return MOTION_KEY_ZERO;
  const { significand, exponent }: IAutoMovieBinary64Dyadic =
    decomposeFiniteBinary64(value);
  if (exponent >= 0)
    return { numerator: significand << BigInt(exponent), denominator: 1n };
  // Cancel common factors of 2 directly via trailing-zero count on the 53-bit significand.
  const mag: number = Number(significand < 0n ? -significand : significand);
  const low: number = mag >>> 0;
  const tz: number =
    low !== 0
      ? 31 - Math.clz32(low & -low)
      : 63 - Math.clz32(((mag / 4294967296) >>> 0) & -((mag / 4294967296) >>> 0));
  const negExp: number = -exponent;
  const shift: number = tz < negExp ? tz : negExp;
  const reduced: bigint = shift === 0
    ? significand
    : significand >> BigInt(shift);
  return {
    numerator: reduced,
    denominator: shift === negExp ? 1n : 1n << BigInt(negExp - shift),
  };
}
