/**
 * Build the row-major matrix that crosses the supplied vector with another
 * vector.
 *
 * Provide three finite Cartesian coordinates. The result is a fresh
 * nine-element matrix. A wrong length throws.
 */
export function skew(vector: readonly number[]): number[] {
  if (vector.length !== 3)
    throw new Error(
      "matrix3: three-coordinate cross-product operand required",
    );
  return [
    0,
    -vector[2]!,
    vector[1]!,
    vector[2]!,
    0,
    -vector[0]!,
    -vector[1]!,
    vector[0]!,
    0,
  ];
}
