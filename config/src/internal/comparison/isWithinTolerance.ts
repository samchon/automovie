/** Whether two scalars differ by no more than a finite non-negative tolerance. */
export function isWithinTolerance(a: number, b: number, eps: number): boolean {
  return Number.isFinite(eps) && eps >= 0 && Math.abs(a - b) <= eps;
}
