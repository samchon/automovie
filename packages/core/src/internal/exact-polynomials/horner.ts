/** Evaluate the normalized polynomial at `x` by Horner's rule. */
export function horner(
  coefficients: readonly number[],
  degree: number,
  x: number,
): number {
  let value: number = coefficients[degree]!;
  for (let i: number = degree - 1; i >= 0; i--)
    value = value * x + coefficients[i]!;
  return value;
}
