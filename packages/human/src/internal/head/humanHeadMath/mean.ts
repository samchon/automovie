export function mean(v: readonly number[]): number {
  return v.reduce((s: number, x: number): number => s + x, 0) / v.length;
}
