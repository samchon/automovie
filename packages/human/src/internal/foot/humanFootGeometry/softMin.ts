export function softMin(a: number, b: number, k: number): number {
  const m: number = Math.min(a, b);
  return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k));
}
