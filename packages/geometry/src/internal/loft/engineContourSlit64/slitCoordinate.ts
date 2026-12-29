/** Keep rounded witnesses inside the endpoint box used to reject pairs. */
export function slitCoordinate(a: number, b: number, t: number): number {
  if (t === 0) return a;
  if (t === 1) return b;
  const span = b - a;
  const p = Math.abs(span) === Infinity ? (1 - t) * a + t * b : a + t * span;
  return Math.min(Math.max(a, b), Math.max(Math.min(a, b), p));
}
