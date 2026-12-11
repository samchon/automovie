import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../validation/IAutoMovieRecoveryError";
import type { IAutoMovieRegisteredConicArc } from "./IAutoMovieRegisteredConicArc";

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
    | IAutoMovieResult.ISuccess<IFitted, IAutoMovieRecoveryError>
    | IAutoMovieResult.IFailure<IUnfitted, IAutoMovieRecoveryError>;

  /** Arcs fitted over all or part of the supplied source domain. */
  export interface IFitted extends IObservation {
    /** Whether warnings report any intervals omitted from the fit. */
    type: "complete" | "partial";

    /** Arc coefficients in source interval order. */
    arcs: readonly [IAutoMovieRegisteredConicArc, ...IAutoMovieRegisteredConicArc[]];

    /** Maximum sampled error of the admitted arcs in millimetres. */
    maximumSampleErrorMm: number;

    /** Whether the method proves a continuous error bound. */
    certified: boolean;
  }

  /** Attempt metadata when the method admitted no arc coefficients. */
  export interface IUnfitted extends IObservation {
    /** No arcs were admitted. */
    arcs: readonly [];

    /** Sentinel value when no arc error was measured. */
    maximumSampleErrorMm: 0;

    /** There is no continuous fit certificate. */
    certified: false;
  }

  /** Observations retained for every outcome. */
  export interface IObservation {
    /** Algorithm or adaptation that performed the fit. */
    method: string;

    /** Number of source evaluation and derivative calls. */
    queries: number;
  }
}
