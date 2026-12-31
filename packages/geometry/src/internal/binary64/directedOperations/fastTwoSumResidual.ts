/** FastTwoSum residual of `a + b`; an exact zero residual never widens a tie. */
export function fastTwoSumResidual(a: number, b: number, sum: number): number {
  return Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
}
