import {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieMatrix4,
} from "@automovie/interface";
import {
  identity as identityMatrix4,
  compose as composeMatrix4,
  multiply as multiplyMatrix4,
  position as positionMatrix4,
  transformPoint as transformPointMatrix4,
  transformDirection as transformDirectionMatrix4,
  decompose as decomposeMatrix4,
} from "../internal/matrix/matrix4";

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
export namespace AutoMovieEngineMatrix4 {
  /** Create a column-major four-by-four identity matrix. */
  export function identity(): number[] {
    return identityMatrix4();
  }

  /**
   * Build a column-major affine scale, rotation and translation.
   *
   * Use a unit quaternion and per-axis source scale. A zero scale collapses
   * its basis column.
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
   * Map a point to the destination frame using a column-major affine matrix.
   */
  export function transformPoint(
    m: readonly number[],
    p: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return transformPointMatrix4(m, p);
  }

  /**
   * Map a direction through the matrix's linear basis.
   *
   * Scale and shear are retained. The output is unnormalized.
   */
  export function transformDirection(
    m: readonly number[],
    d: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return transformDirectionMatrix4(m, d);
  }

  /**
   * Extract translation, rotation and nonnegative scale from an affine matrix.
   *
   * Sheared or mirrored bases yield an approximate rotation. Complete
   * collapsed axes from surviving basis columns, using identity when all
   * collapse.
   */
  export function decompose(m: number[]): IAutoMovieMatrix4.IDecomposeResult {
    return decomposeMatrix4(m);
  }
}
