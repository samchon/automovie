import type { IInterval } from "../built-space-slice/IInterval";
import type { ILinear } from "./ILinear";

/**
 * The parameters where a linear quantity lies between two bounds.
 */
export function between(
  value: ILinear,
  lo: number,
  hi: number,
): IInterval | null {
  if (value.rate === 0)
    return value.start >= lo && value.start <= hi
      ? { lo: -Infinity, hi: Infinity }
      : null;
  const first: number = (lo - value.start) / value.rate;
  const second: number = (hi - value.start) / value.rate;
  return { lo: Math.min(first, second), hi: Math.max(first, second) };
}
