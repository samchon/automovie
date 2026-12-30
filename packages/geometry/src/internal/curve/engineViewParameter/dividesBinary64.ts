/** Whether a quotient has a nonzero divisor and fits binary64. */
export function dividesBinary64(
  numerator: number,
  denominator: number,
): boolean {
  return denominator !== 0 && Math.abs(numerator / denominator) < Infinity;
}
