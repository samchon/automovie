/**
 * Hermite step from `a` to `b`, descending when `b` lies below `a`, as UMA's
 * `UMAWrinkleProceduralGenerator.Smooth`.
 */
export function smoothHumanRelief(a: number, b: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
