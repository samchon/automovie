import type { IAutoMovieExportRequest, IAutoMovieExportSource } from "../export";

/**
 * Bind an export request to an acquired, immutable source.
 *
 * Refuse a different revision. Include captureBytes in the budget. The caller
 * holds the lease until every derived plan is released, including refinements.
 */
export interface IAutoMovieFilmDeliveryGeneration {
  readonly type: "generation";
  readonly generation: IAutoMovieExportSource.IGeneration;
  readonly request: IAutoMovieExportRequest;
}
