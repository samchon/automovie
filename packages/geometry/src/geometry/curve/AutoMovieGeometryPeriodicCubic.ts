import { createPeriodicCubic } from "../../internal/periodic-cubic/createPeriodicCubic";
import type { IAutoMoviePeriodicCubic } from "../construction/IAutoMoviePeriodicCubic";

/**
 * The periodic cubic through equally spaced controls: a value reader and an outward range.
 * The range encloses the computed reader, not the exact solution of the cyclic
 * equations, and its ends need not be extrema.
 */
export namespace AutoMovieGeometryPeriodicCubic {
  /**
   * Solve the cyclic curvatures once for both readers, which own a copy of the
   * controls. Controls so large that the solve or a reading could leave binary64
   * throw.
   *
   * @param values Three controls or more.
   */
  export function create(
    values: readonly number[],
  ): IAutoMoviePeriodicCubic.IPrepared {
    return createPeriodicCubic(values);
  }
}
