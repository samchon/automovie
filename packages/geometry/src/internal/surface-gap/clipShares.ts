import type { ISurfaceGapShares } from "./ISurfaceGapShares";

/**
 * Keep the shares at which something that changes evenly over the whole way is not below 0.
 *
 * @param begin Its value at the share 0.
 * @param end Its value at the share 1.
 */
export function clipShares(shares: ISurfaceGapShares | null, begin: number, end: number): ISurfaceGapShares | null {
  if (shares === null || (begin < 0 && end < 0)) return null;
  if (begin >= 0 && end >= 0) return shares;
  const passed: number = begin / (begin - end);
  const from: number = begin < 0 ? Math.max(shares.from, passed) : shares.from;
  const to: number = end < 0 ? Math.min(shares.to, passed) : shares.to;
  return from <= to ? { from, to } : null;
}
