/** Reduce a value to `[0, period)`. */
export function solidCycleReduce(x: number, period: number): number {
  const r: number = x % period;
  return r < 0 ? r + period : r;
}
