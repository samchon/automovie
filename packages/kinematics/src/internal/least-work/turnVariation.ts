/**
 * Bound the rates of a turn by those of its rotation vector.
 *
 * A turn is the exponential of a matrix, and such an exponential never lengthens
 * anything. So each of its derivatives by that matrix is at most the product of the
 * lengths of the changes, as Duhamel's integral shows. The chain rule for the exponential
 * of a function then gives the rows.
 *
 * @param vector Greatest length of the rotation vector and of its first to fourth rate,
 *   radians.
 */
export function turnVariation(vector: Float64Array): Float64Array {
  const a: number = vector[1]!;
  const b: number = vector[2]!;
  const c: number = vector[3]!;
  const d: number = vector[4]!;
  return Float64Array.of(
    1,
    a,
    a * a + b,
    a * a * a + 3 * a * b + c,
    a * a * a * a + 6 * a * a * b + 4 * a * c + 3 * b * b + d,
  );
}
