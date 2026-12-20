import type { AutoMovieGeometryMatrix2 } from "../../../math/algebra/AutoMovieGeometryMatrix2";

/**
 * Invert a 2x2 matrix by its adjugate over its determinant.
 *
 * A singular matrix yields nonfinite entries, so a caller that refuses one
 * checks the determinant first.
 */
export function inverse(
  matrix: AutoMovieGeometryMatrix2.Matrix,
): AutoMovieGeometryMatrix2.MutableMatrix {
  // EJML UnrolledInverseFromMinor_DDRM.inv, l.113: unrolled minors with one
  // shared determinant, matching the inversions this replaced.
  const determinant: number =
    matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  return [
    [matrix[1][1] / determinant, -matrix[0][1] / determinant],
    [-matrix[1][0] / determinant, matrix[0][0] / determinant],
  ];
}
