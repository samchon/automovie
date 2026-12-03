import type { IAutoMovieEllipticLoftSpan } from "./IAutoMovieEllipticLoftSpan";

/**
 * Parallel elliptical sections driven by piecewise cubic Bernstein profiles, in
 * metres: the section plane is XZ and the station is Y.
 *
 * Assumes aligned ellipse axes and describes an open lateral surface; end caps
 * and hidden interior shape need separate observations.
 */
export interface IAutoMovieEllipticLoft {
  /**
   * Increasing, adjacent physical Y intervals; neighbours share endpoint values
   * exactly.
   */
  spans: IAutoMovieEllipticLoftSpan[];
}
