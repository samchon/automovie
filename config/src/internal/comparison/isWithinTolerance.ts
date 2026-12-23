/** Whether two scalars differ by no more than the tolerance. */
export function isWithinTolerance(a: number, b: number, eps: number): boolean {
  return Math.abs(a - b) <= eps;
}
