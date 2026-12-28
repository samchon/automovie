import type { IAutoMovieMassCenter } from "./IAutoMovieMassCenter";
import type { IAutoMovieMassContribution } from "./IAutoMovieMassContribution";
import type { IAutoMovieMassMoments } from "./IAutoMovieMassMoments";
import type { IAutoMovieMassValue } from "./IAutoMovieMassValue";

/**
 * Mass and center summary answered for a `body`-level mass request.
 *
 * Intentionally omits moments of inertia so no reader mistakes their absence
 * for zero. Requests that omit mass carry no summary field at all.
 */
export interface IAutoMovieMassSummary {
  /** Aggregate mass state across {@link contributions}. */
  readonly mass: IAutoMovieMassValue;

  /** Aggregate center of mass in the owning frame, metres. */
  readonly center: IAutoMovieMassCenter;

  /** Individual non-decoration contributions in deterministic order. */
  readonly contributions: readonly IAutoMovieMassContribution[];
}

export namespace IAutoMovieMassSummary {
  /** Full mass, center and moments summary answered for a `model`-level request or rig link. */
  export interface IModel extends IAutoMovieMassSummary {
    /** Aggregate inertia tensor about {@link center} in the owning frame, kg m². */
    readonly moments: IAutoMovieMassMoments;
  }
}
