/** A share that leaves nothing and reaches one without an edge. */
export function smoothHumanShare(x: number): number {
  const way: number = Math.min(1, Math.max(0, x));
  return way * way * (3 - 2 * way);
}
