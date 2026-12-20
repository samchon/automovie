import type { IAutoMovieExportRequest, IAutoMovieExportSource } from "../export";
import type { IAutoMovieFilmDeliveryPlan } from "./IAutoMovieFilmDeliveryPlan";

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
  /** Destination addresses after mesh splitting and resource sharing, in source channel order. */
  readonly bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[];
  /** Static bindings before byte conversion. Check them against the retained generation. */
  readonly resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
}
