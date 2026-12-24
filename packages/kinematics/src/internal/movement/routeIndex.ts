// Right-continuous at a key, clamped outside the published clock.
export function routeIndex<T>(
  rows: readonly T[],
  time: number,
  start: (row: T) => number,
): number {
  let lo: number = 0;
  let hi: number = rows.length;
  while (lo < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (start(rows[mid]!) <= time) lo = mid + 1;
    else hi = mid;
  }
  return Math.max(0, lo - 1);
}
