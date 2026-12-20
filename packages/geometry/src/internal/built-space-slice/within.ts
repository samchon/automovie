import type { IInterval } from "./IInterval";

/**
 * An interval narrowed to `[lo, hi]`, or null when nothing is left.
 */
export function within(
  interval: IInterval,
  lo: number,
  hi: number,
): IInterval | null {
  const narrowed: IInterval = {
    lo: Math.max(interval.lo, lo),
    hi: Math.min(interval.hi, hi),
  };
  return narrowed.lo <= narrowed.hi ? narrowed : null;
}
