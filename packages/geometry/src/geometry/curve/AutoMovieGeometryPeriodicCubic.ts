import { createPeriodicCubic } from "../../internal/periodic-cubic/createPeriodicCubic";
import type { IAutoMoviePeriodicCubic } from "../construction/IAutoMoviePeriodicCubic";

/**
 * The periodic cubic through equally spaced controls: a value reader and an outward range.
 * The range encloses the computed reader, not the exact solution of the cyclic
 * equations, and its ends need not be extrema.
 */
export namespace AutoMovieGeometryPeriodicCubic {
  /**
   * Solve the cyclic curvatures once for both readers.
   *
   * @param values Three controls or more, which stay unchanged as long as the readers are used.
   */
  export function create(
    values: readonly number[],
  ): IAutoMoviePeriodicCubic.IPrepared {
    return createPeriodicCubic(values);
  }
}
