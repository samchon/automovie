import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
} from "@automovie/interface";

/**
 * Compiler-owned delivery admission input verifying request parameters,
 * captured basis/units/revision/byte budget, scoped loss grants, and error
 * budgets without serializing output bytes.
 */
export interface IDeliveryAdmissionInput {
  readonly request: IAutoMovieExportRequest;
  readonly capture: {
    readonly revision: string;
    readonly basis: IAutoMovieExportSource.IGeneration["basis"];
    readonly metersPerUnit: number;
    readonly captureBytes: number;
    readonly production: IAutoMovieExportSource.IProduction | null;
  } | null;
  readonly resources: readonly IAutoMovieExportResource[];
  readonly outcomes: readonly IAutoMovieExportOutcome[];
  readonly localTracks?: boolean;
}
