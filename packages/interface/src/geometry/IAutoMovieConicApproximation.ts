import type { IAutoMovieConicApproximationFitted } from "./IAutoMovieConicApproximationFitted";
import type { IAutoMovieConicApproximationRefused } from "./IAutoMovieConicApproximationRefused";

/**
 * Work limits and results for planar conic fitting in millimetres. Each arc
 * uses endpoint weights of one and a positive middle weight. Collinear controls
 * with a middle weight of one represent a line.
 */
export namespace IAutoMovieConicApproximation {
  /** Required sampled fit tolerance and subdivision limits. */
  export interface IOptions {
    /** Requested sampled geometric tolerance, in millimetres. */
    toleranceMm: number;

    /** Maximum accepted and unresolved leaf intervals in the resulting net. */
    maximumArcs: number;

    /** Maximum bisection depth per supplied source interval. */
    maximumDepth: number;
  }

  /**
   * Outcome of fitting the supplied source intervals. A partial result carries
   * only the admitted arcs. A refusal carries diagnostics and an empty arc
   * list.
   */
  export type IResult =
    | IAutoMovieConicApproximationFitted
    | IAutoMovieConicApproximationRefused;

  /** Observations retained for every outcome. */
  export interface IObservation {
    /** Algorithm or adaptation that performed the fit. */
    method: string;

    /** Admission failures, unresolved intervals and method qualifications. */
    diagnostics: readonly string[];

    /** Number of source evaluation and derivative calls. */
    queries: number;
  }
}
