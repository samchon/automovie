/*
 * Phase reduced to `[0, 2 pi)`.
 */
export function wrap(t: number): number {
  const r: number = t % (2 * Math.PI);
  return r < 0 ? r + 2 * Math.PI : r;
}
