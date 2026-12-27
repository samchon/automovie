import type { ITrackLimits } from "../approach-laying/ITrackLimits";

/**
 * Keep both end rates and bound the acceleration of each Hermite gap.
 *
 * For mean speed m and d = acceleration * duration / 2, the two ends
 * require |2u + v - 3m| and |u + 2v - 3m| at most d. Project both
 * strips and the next rate interval onto u, then choose forward inside
 * the remaining intervals. Only the actual sum can certify interior speed
 * and range. An empty interval gives no conclusion about other curves.
 */
export function boundSpanRates(
  times: ArrayLike<number>,
  values: ArrayLike<number>,
  guide: Float64Array,
  { speed, acceleration }: Pick<ITrackLimits, "speed" | "acceleration">,
): Float64Array | null {
  const n = times.length;
  if (n < 3 || !Number.isFinite(acceleration) || Math.abs(guide[n - 1]!) > speed)
    return null;
  const low = new Float64Array(n);
  const high = new Float64Array(n);
  low[n - 1] = guide[n - 1]!;
  high[n - 1] = guide[n - 1]!;
  for (let i = n - 2; i >= 0; --i) {
    const h = times[i + 1]! - times[i]!;
    const m = (values[i + 1]! - values[i]!) / h;
    const d = acceleration * h / 2;
    if (!(h > 0) || !Number.isFinite(d) || !Number.isFinite(3 * m)) return null;
    const nextLow = low[i + 1]!;
    const nextHigh = high[i + 1]!;
    low[i] = Math.max(-speed, m - d, (3 * m - d - nextHigh) / 2, 3 * m - d - 2 * nextHigh);
    high[i] = Math.min(speed, m + d, (3 * m + d - nextLow) / 2, 3 * m + d - 2 * nextLow);
    if (!(low[i]! <= high[i]!)) return null;
  }
  if (!(low[0]! <= guide[0]! && guide[0]! <= high[0]!)) return null;
  const rates = guide.slice();
  let changed = false;
  for (let i = 1; i < n; ++i) {
    const h = times[i]! - times[i - 1]!;
    const m = (values[i]! - values[i - 1]!) / h;
    const d = acceleration * h / 2;
    const u = rates[i - 1]!;
    const least = Math.max(low[i]!, 3 * m - 2 * u - d, (3 * m - u - d) / 2);
    const most = Math.min(high[i]!, 3 * m - 2 * u + d, (3 * m - u + d) / 2);
    if (!(least <= most)) return null;
    if (i === n - 1) break;
    rates[i] = Math.min(most, Math.max(least, guide[i]!));
    if (!Number.isFinite(rates[i]!)) return null;
    changed ||= rates[i] !== guide[i];
  }
  return changed ? rates : null;
}
