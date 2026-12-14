/**
 * Transpose a row-major 3x3 matrix.
 *
 * Throws for a wrong length.
 */
export function transpose(matrix: readonly number[]): number[] {
  if (matrix.length !== 9)
    throw new Error("matrix3: complete row-major matrix required");
  return [
    matrix[0]!,
    matrix[3]!,
    matrix[6]!,
    matrix[1]!,
    matrix[4]!,
    matrix[7]!,
    matrix[2]!,
    matrix[5]!,
    matrix[8]!,
  ];
}
