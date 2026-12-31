import type { AutoMovieGeometryMatrix2 } from "../../../math/algebra/AutoMovieGeometryMatrix2";

import { exactMatrix } from "../exactMatrix";
import { needsExactMinor } from "../needsExactMinor";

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
  const a: number = matrix[0][0], b: number = matrix[0][1];
  const c: number = matrix[1][0], d: number = matrix[1][1];
  const wide: boolean =
    needsExactMinor(a) || needsExactMinor(b) || needsExactMinor(c) || needsExactMinor(d);
  const ad: number = wide ? 0 : a * d;
  const bc: number = wide ? 0 : b * c;
  const determinant: number = ad - bc;
  // Two products and a subtraction can hide a small nonzero determinant.
  if (wide || Math.abs(determinant) <= 4 * Number.EPSILON * (Math.abs(ad) + Math.abs(bc))) {
    const inverse: number[] | null = exactMatrix([a, b, c, d], 2, "inverse");
    if (inverse !== null) return [[inverse[0]!, inverse[1]!], [inverse[2]!, inverse[3]!]];
    return [[d / 0, -b / 0], [-c / 0, a / 0]];
  }
  return [[d / determinant, -b / determinant], [-c / determinant, a / determinant]];
}
