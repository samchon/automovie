import { BITS } from "../texture-admission/BITS";

/**
 * Return the next larger binary64 value, including at zero and overflow.
 * Not `adjacentFloat64`: interval bounds keep Infinity as a sentinel and round
 * outward into it, where the shared finite stepper throws.
 */
export function up(value: number): number {
  if (value === Infinity) return value;
  if (value === 0) return Number.MIN_VALUE;
  BITS.setFloat64(0, value);
  const bits: bigint = BITS.getBigUint64(0);
  BITS.setBigUint64(0, value > 0 ? bits + 1n : bits - 1n);
  return BITS.getFloat64(0);
}
