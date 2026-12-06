/** Mean of a list. */
export function humanHeadMathMean(v: readonly number[]): number {
  return v.reduce((s: number, x: number): number => s + x, 0) / v.length;
}
