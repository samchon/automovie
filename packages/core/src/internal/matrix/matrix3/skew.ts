/**
 * Build the row-major cross-product matrix of a vector.
 *
 * Multiplying it by `w` gives the cross product of `vector` and `w`. Throws for
 * a wrong length.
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
