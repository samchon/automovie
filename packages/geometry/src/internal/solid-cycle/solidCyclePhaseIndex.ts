/**
 * Index crossing candidates on [-period, period] in original segment order.
 *
 * The nearest image is monotone in the query phase. Enumerate its range
 * using the reader's rounded operations at both extremes. A crossing lies
 * between the two translated phases, so monotone bucket selection with
 * both ends included cannot drop it, even at a rounded seam.
 */
export function solidCyclePhaseIndex(
  ends: Float64Array,
  period: number,
): { starts: Uint32Array; offsets: Uint32Array; bucket: (phase: number) => number } | undefined {
  if (!(period > 0 && Number.isFinite(period)) || !ends.length || ends.length > 0xffffffff) return undefined;
  const n: number = ends.length / 6;
  const starts: Uint32Array = new Uint32Array(n + 1);
  // Limit candidate storage to the number of scalars in the input.
  // Highly folded cycles retain the linear scan instead.
  const count: number | undefined = fill();
  if (count === undefined) return undefined;
  const offsets: Uint32Array = new Uint32Array(count);
  // The first pass counted each bin. Prefix ends become starts as the
  // second pass fills the bins backwards in reverse segment order.
  for (let i: number = 1; i < n; ++i) starts[i] = starts[i]! + starts[i - 1]!;
  starts[n] = count;
  fill(offsets);
  return { starts, offsets, bucket };

  function fill(data?: Uint32Array): number | undefined {
    let used: number = 0;
    for (let step: number = 0; step < ends.length; step += 6) {
      const k: number = data ? ends.length - 6 - step : step;
      let previous: number = -1;
      const midpoint: number = ends[k + 3]!;
      const first: number = -Math.round((midpoint + period) / period);
      const last: number = -Math.round((midpoint - period) / period);
      if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return undefined;
      for (let image: number = first; image <= last; ++image) {
        const a: number = ends[k]! + image * period;
        const b: number = ends[k + 1]! + (ends[k + 2]! + image) * period;
        const low: number = Math.min(a, b);
        const high: number = Math.max(a, b);
        if (low > period || high < -period || low === high) continue;
        const end: number = bucket(Math.min(period, high));
        for (let i: number = bucket(Math.max(-period, low)); i <= end; ++i) {
          if (i <= previous) continue;
          previous = i;
          if (++used > ends.length) return undefined;
          if (data) {
            const index: number = starts[i]! - 1;
            starts[i] = index;
            data[index] = k;
          } else starts[i] = starts[i]! + 1;
        }
      }
    }
    return used;
  }

  function bucket(phase: number): number {
    return Math.min(n - 1, Math.floor((phase / period + 1) * (n / 2)));
  }
}
