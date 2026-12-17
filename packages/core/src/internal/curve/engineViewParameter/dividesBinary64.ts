/** Whether a quotient stays within binary64, before it is formed. */
export function dividesBinary64(
  numerator: number,
  denominator: number,
): boolean {
  return (
    denominator !== 0 &&
    Math.abs(numerator) <= Math.abs(denominator) * Number.MAX_VALUE
  );
}
