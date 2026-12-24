
import { createPeriodicCubic } from "../../internal/periodic-cubic/createPeriodicCubic";
import type { IAutoMoviePeriodicCubic } from "../construction/IAutoMoviePeriodicCubic";

/**
 * The existing periodic cubic's value reader and a local outward range.
 * Preparation and reading retain the original 64 Jacobi sweeps and literal
 * expression. Range conversion encloses that computed reader, not an exact
 * solution of the infinite-precision cyclic equations or tight extrema.
 */
export namespace AutoMovieGeometryPeriodicCubic {
  /**
   * Prepare the same cyclic curvature solve once for both current consumers.
   * Values contain at least three finite controls and remain unchanged for the
   * reader lifetime. Value reading retains the original caller-owned admission;
   * range validates those premises and its finite proof arithmetic explicitly.
   */
  export function create(
    values: readonly number[],
  ): IAutoMoviePeriodicCubic.IPrepared {
    return createPeriodicCubic(values);
  }
}
