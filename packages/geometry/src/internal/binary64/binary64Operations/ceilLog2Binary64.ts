import { decomposeFiniteBinary64 } from "./decomposeFiniteBinary64";

/**
 * Exact `ceil(log2(x))` computed directly from the IEEE 754 binary64 exponent
 * and significand bits, without host `Math.log2`.
 *
 * Handles exact powers of two, both adjacent binary64 neighbours of powers of
 * two, all subnormals (`2^-1074` through `2^-1022 - 2^-1074`), and special
 * values (`0 -> -Infinity`, `< 0` or `NaN -> NaN`, `Infinity -> Infinity`).
 */
export function ceilLog2Binary64(x: number): number {
  if (x === 0) return -Infinity;
  if (x === Infinity) return Infinity;
  if (x > 0) return positive(x);
  return NaN;
}

function positive(x: number): number {
  const { significand, exponent } = decomposeFiniteBinary64(x);
  const floorLog2: number = exponent + significand.toString(2).length - 1;
  return (significand & (significand - 1n)) === 0n ? floorLog2 : floorLog2 + 1;
}
