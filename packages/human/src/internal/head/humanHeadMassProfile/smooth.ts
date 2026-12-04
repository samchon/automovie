export function smooth(u: number): number {
  const x: number = Math.min(1, Math.max(0, u));
  return x * x * x * (10 - 15 * x + 6 * x * x);
}
