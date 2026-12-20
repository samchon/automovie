import type { IInterval } from "../built-space-slice/IInterval";

/**
 * The common part of two intervals, or null when they do not overlap.
 */
export function meet(
  left: IInterval | null,
  right: IInterval | null,
): IInterval | null {
  if (left === null || right === null) return null;
  const lo: number = Math.max(left.lo, right.lo);
  const hi: number = Math.min(left.hi, right.hi);
  return lo < hi ? { lo, hi } : null;
}
