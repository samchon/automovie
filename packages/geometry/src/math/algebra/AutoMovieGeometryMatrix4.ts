import {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieMatrix4,
} from "@automovie/interface";

import {
  compose as composeMatrix4,
  decompose as decomposeMatrix4,
  identity as identityMatrix4,
  invert as invertMatrix4,
  multiply as multiplyMatrix4,
  normalMatrix as normalMatrix4,
  position as positionMatrix4,
  transformDirection as transformDirectionMatrix4,
  transformPoint as transformPointMatrix4,
} from "../../internal/matrix/matrix4";

/**
 * Pure 4×4 matrix math in column-major order, element `m[col * 4 + row]`, the
 * storage order of glTF and `three.js`.
 *
 * The interface never exposes a matrix: nodes carry translation, rotation and
 * scale so every value stays animatable (`IAutoMovieTransform`). Composing a
 * hierarchy under non-uniform scale needs a real matrix product, because a
 * scaled parent rotating a child produces a shear that no translation, rotation
 * and scale triple can carry, so the engine composes world matrices here and
 * hands them to the renderer. Every function leaves its inputs unchanged and
 * returns a new value.
 */
export namespace AutoMovieGeometryMatrix4 {
  /** Create a column-major four-by-four identity matrix. */
  export function identity(): number[] {
    return identityMatrix4();
  }

  /**
   * Build a column-major affine matrix that scales, rotates and then translates
   * a point.
   *
   * Supply a unit rotation quaternion. Scale is per source axis, and a zero
   * factor collapses its basis column. Translation is in the destination
   * frame.
   */
  export function compose(
    t: IAutoMovieVector3,
    r: IAutoMovieQuaternion,
    s: IAutoMovieVector3,
  ): number[] {
    return composeMatrix4(t, r, s);
  }

  /**
   * Multiply two column-major four-by-four matrices into a fresh matrix.
   *
   * For transforms, the right-hand matrix acts first. Provide complete
   * matrices. Scalar products and sums retain binary64 rounding and range.
   */
  export function multiply(a: number[], b: number[]): number[] {
    return multiplyMatrix4(a, b);
  }

  /**
   * Read a column-major affine matrix's translation into a fresh vector.
   *
   * For a world matrix, this is the world position of the matrix's local
   * origin.
   */
  export function position(m: number[]): IAutoMovieVector3 {
    return positionMatrix4(m);
  }

  /**
   * Map a point through a column-major affine transform.
   *
   * Apply its three basis columns and translation. Supply a point in the source
   * frame and an affine matrix. The result is a fresh point in the destination
   * frame.
   */
  export function transformPoint(
    m: readonly number[],
    p: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return transformPointMatrix4(m, p);
  }

  /**
   * Map a direction through a column-major affine transform.
   *
   * Apply its three basis columns without the translation, so a scaled or
   * sheared basis also scales or shears the direction.
   *
   * @param m The column-major affine matrix.
   * @param d The direction in the source frame.
   * @returns The direction in the destination frame, not normalized.
   */
  export function transformDirection(
    m: readonly number[],
    d: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return transformDirectionMatrix4(m, d);
  }

  /**
   * Invert a column-major four-by-four matrix into a fresh matrix.
   *
   * Returns `null` when the determinant is zero or the determinant, its
   * reciprocal, or any scaled cofactor overflows binary64.
   */
  export function invert(m: readonly number[]): number[] | null {
    return invertMatrix4(m);
  }

  /**
   * Compute the row-major three-by-three normal matrix (inverse-transpose of
   * the upper-left linear block) of a column-major four-by-four matrix.
   *
   * Multiply a surface normal by the returned nine-element row-major matrix
   * (matching `AutoMovieGeometryMatrix3.apply`) to keep it perpendicular
   * to transformed tangents. Returns `null` when the linear block is singular
   * or any intermediate determinant or cofactor quotient overflows binary64.
   */
  export function normalMatrix(m: readonly number[]): number[] | null {
    return normalMatrix4(m);
  }

  /**
   * Read translation, unit rotation and scale from a column-major affine matrix.
   *
   * Scale is the length of each basis column, and that of X is negative where
   * the matrix mirrors. For an unsheared basis, composing these fields recovers
   * the transform to rounding. A collapsed basis is completed from its surviving
   * directions, with identity rotation when all axes collapse.
   *
   * A sheared basis has no such parts. Its rotation keeps the X axis and the
   * plane of X and Y. Subnormal columns can amplify their stored directional
   * error.
   */
  export function decompose(m: number[]): IAutoMovieMatrix4.IDecomposeResult {
    return decomposeMatrix4(m);
  }
}
