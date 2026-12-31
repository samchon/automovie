/**
 * C2 cubic polynomial smooth minimum (`smoothUnion`) yielding `-k/6` at equal zero distances
 * (matching `blendLoftReadings.ts` effective blend depth `k/6` for physical join width `k` in mm).
 */
export function smoothUnionSD(a: number, b: number, k: number): number {
  if (k <= 1e-6) return a < b ? a : b;
  const h: number = Math.max(k - Math.abs(a - b), 0) / k;
  return (a < b ? a : b) - (h * h * h * k) / 6;
}
