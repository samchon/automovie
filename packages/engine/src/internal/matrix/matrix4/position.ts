import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read a column-major affine matrix's translation into a fresh vector.
 *
 * For a world matrix, this is the world position of the matrix's local
 * origin.
 */
export function position(m: number[]): IAutoMovieVector3 {
  return { x: m[12]!, y: m[13]!, z: m[14]! };
}
