import type {
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartSurface,
} from "..";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRecoveryError } from "../validation/IAutoMovieRecoveryError";

/**
 * A selected chart batch shares one boundary-network pass before fitting.
 * Independent fallback networks can preserve fitted siblings when the shared
 * network fails. Read each receipt's type and continuity qualification.
 */
export namespace IAutoMovieRecoveryChartBatch {
  /** The selected observations, shared boundary owner and fit policy. */
  export interface IInput {
    /** Source charts with millimetre positions and declared boundary ancestry. */
    charts: IAutoMovieRecoveryChartBoundaryNetwork.IInput["charts"];

    /** Shared boundary registry used during this observation pass. */
    owner: IAutoMovieRecoveryChartBoundaryNetwork.IInput["owner"];

    /** Fit policy applied to each chart after boundary registration. */
    fit: IFitPolicy;
  }

  /** Discrepancy and work limits shared by the chart fits. */
  export interface IFitPolicy {
    /** Positive finite positional discrepancy, in millimetres. */
    toleranceMm: number;

    /** Positive integer limit on fitted boundary spans. */
    maxSpans: number;

    /** Turning-angle threshold for preserving a corner, in degrees. */
    cornerDegrees: number;

    /** Positive integer limit on chart patches. */
    maxPatches: number;

    /** Positive integer limit on numerical iterations. */
    maxIterations: number;

    /** Maximum retained area-quadrature rows per fit. Defaults to 250,000. */
    maxObservationRows?: number;

    /**
     * Maximum residual refinement rounds after the initial fit. Defaults to
     * four.
     */
    maxRefinements?: number;

    /**
     * Nonnegative physical-gradient weight length in millimetres. Defaults to
     * zero.
     */
    physicalGradientLengthMm?: number;
  }

  /** The boundary and fit stage reached by one selected chart. */
  export type IResult =
    | IAutoMovieResult.ISuccess<IFitted, IAutoMovieRecoveryError>
    | IAutoMovieResult.IFailure<
        INetworkRefused | IFitRefused,
        IAutoMovieRecoveryError
      >;

  /** Registered chart with its computed fit. */
  export interface IFitted extends IBoundaryEvidence {
    /** Chart with refined boundary chords and physical vertex keys. */
    chart: IAutoMovieRecoveryChartBoundaryNetwork.IResult["charts"][number];

    /** Fit with its own qualification, independent of the boundary network. */
    fit: IAutoMovieRecoveryChartSurface.IFitResult;
  }

  /** Registered chart whose local map or fit refused. */
  export interface IFitRefused extends IBoundaryEvidence {
    /** The local map or fit stopped. */
    type: "chart-fit-refused";

    /** Network chart before local chord refinement. */
    chart: IAutoMovieRecoveryChartBoundaryNetwork.IResult["charts"][number];

    /** Fitting did not produce a value. */
    fit: null;
  }

  /** Chart that could not bind to a boundary network. */
  export interface INetworkRefused extends IBoundaryEvidence {
    /** The boundary network stopped before a chart was admitted. */
    type: "boundary-network-refused";

    /** No chart was registered. */
    chart: null;

    /** Fitting did not start. */
    fit: null;

    /** The shared network failed. */
    sharedBoundaryQualified: false;

    /** No displacement was measured for the refused chart. */
    networkMaximumPointChangeMm: 0;
  }

  /** Boundary evidence retained alongside each chart outcome. */
  export interface IBoundaryEvidence {
    /** Stable chart name supplied by the caller. */
    name: string;

    /** Whether the shared boundary network succeeded for the selected batch. */
    sharedBoundaryQualified: boolean;

    /**
     * Largest measured displacement in the current boundary network, in
     * millimetres.
     */
    networkMaximumPointChangeMm: number;

    /** Shared boundary diagnostics observed as the batch is consumed. */
    diagnostics: string[];
  }
}
