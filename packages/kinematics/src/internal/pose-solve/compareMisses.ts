import type { IPoseMiss } from "./IPoseMiss";

/**
 * Tell which of two poses misses less.
 *
 * By their order the first rank with a difference decides. While the wishes are gathered,
 * all that they miss together decides, because a way to a pose that serves all of them often
 * has to give up some of a strong one for a while.
 *
 * @param gathered How many of the first ranks count together, or 0 to go by their order.
 * @returns Above 0 when `a` is better, below 0 when `b` is.
 */
export function compareMisses(
  a: readonly IPoseMiss[],
  b: readonly IPoseMiss[],
  gathered: number,
): number {
  const compare = (first: number, second: number, shared: number): number => {
    const equal: number = Math.max(EQUAL, EQUAL_PART * Math.max(0, second - shared));
    return second - first > equal ? 1 : first - second > equal ? -1 : 0;
  };
  if (gathered > 0) {
    let first: number = 0;
    let second: number = 0;
    let shared: number = 0;
    for (let rank: number = 0; rank < gathered; ++rank) {
      const one: IPoseMiss = a[rank]!;
      const other: IPoseMiss = b[rank]!;
      first += one.sum;
      second += other.sum;
      shared += Math.min(one.fixed ?? 0, other.fixed ?? 0);
    }
    return compare(first, second, shared);
  }
  for (const [rank, one] of a.entries()) {
    const other: IPoseMiss = b[rank]!;
    const found: number = compare(
      one.sum,
      other.sum,
      Math.min(one.fixed ?? 0, other.fixed ?? 0),
    );
    if (found !== 0) return found;
  }
  return 0;
}
/** Dimensionless squared-residual floor below which two normalized misses count as equal. */
const EQUAL: number = 1e-4;

/** Dimensionless relative squared-residual share (0.1%) below which two normalized misses tie. */
const EQUAL_PART: number = 1e-3;
