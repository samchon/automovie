import type {
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieMeasureCurveLength64,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineCurveLengthQuadrature64";

/**
 * Internal shared GL8 computation for original curve derivatives, with numeric
 * observations separated from each public length owner's admission policy. This
 * module is not re-exported by the curve barrel or a scalar integrator.
 */
export namespace AutoMovieCoreCurveLengthQuadrature64 {
  /**
   * Observe two bounded composite rules without choosing the public policy.
   * Callers admit nonempty pieces, increasing representable domains and integer
   * K in [1,1024]. Derivatives use mm per domain-parameter unit. Zero speed is
   * valid. Endpoint reads are requested only by the strict owner; the legacy
   * cubic owner keeps its original interior-only finite-final test. Callback
   * exceptions propagate, while arithmetic observations accompany the actual
   * computed coarse/fine sums. Their difference is not an error bound.
   */
  export function measure(
    pieces: IAutoMovieMeasureCurveLength64.IPieces,
    subdivisions: number,
    endpoints: boolean,
  ): IAutoMovieCurveLengthQuadrature64.IMeasureResult {
    return implementation.measure(pieces, subdivisions, endpoints);
  }
}
