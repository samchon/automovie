import type { IAutoMovieConicApproximation } from "./IAutoMovieConicApproximation";

/** The method admitted no arc coefficients. */
export interface IAutoMovieConicApproximationRefused
  extends IAutoMovieConicApproximation.IObservation {
  /** The method refused the input or could not retain any arcs. */
  success: false;

  /** Empty arc list. */
  arcs: readonly [];

  /** Sentinel value for a result without measured arc errors. */
  maximumSampleErrorMm: 0;

  /** A refusal carries no continuous fit certificate. */
  certified: false;
}
