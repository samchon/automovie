import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";

/*
 * Apply a column-major 4x4 affine matrix to a point.
 *
 * The matrix is the sixteen-number column-major array `Matrix4.compose` and
 * `Matrix4.multiply` produce, with the translation in elements 12 to 14. The
 * projective row is ignored, so the matrix must be affine, which every composed
 * TRS matrix is.
 * Parameter matrix: Column-major affine matrix of sixteen numbers.
 * Parameter point: Point to transform.
 * Returns: The transformed point, in the matrix's target frame.
 */
export const transformDrawingPoint: typeof AutoMovieEngineMatrix4.transformPoint =
  AutoMovieEngineMatrix4.transformPoint;
