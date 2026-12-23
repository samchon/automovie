import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { SolverRefusal } from "../../refusal/SolverRefusal";

/**
 * Multiply a row-major 3x3 matrix by a column vector.
 *
 * Throws for a wrong length or for a product or partial sum that overflows
 * binary64.
 */
export function apply(
  matrix: readonly number[],
  vector: readonly number[],
): [number, number, number] {
  if (matrix.length !== 9 || vector.length !== 3)
    throw new Error(
      "matrix3: complete matrix and three-coordinate vector required",
    );
  const result: [number, number, number] = [0, 0, 0];
  for (let row: number = 0; row < 3; row++)
    for (let at: number = 0; at < 3; at++) {
      const term: number = matrix[3 * row + at]! * vector[at]!;
      result[row] += term;
      if (
        overflowsBinary64(term) ||
        overflowsBinary64(result[row])
      )
        throw new SolverRefusal("nonfinite", "matrix3: vector product is not representable");
    }
  return result;
}
