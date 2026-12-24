import type { IAutoMovieFluidDrops } from "./IAutoMovieFluidDrops";
import type { IAutoMovieFluidState } from "./IAutoMovieFluidState";
import type { IAutoMovieFluidSurface } from "./IAutoMovieFluidSurface";

/**
 * One frame of a bound fluid feature, returned by lowerFluidFeature: solved state,
 * drawable surface and decorative drops, all produced from one state in that
 * call. This structural interface does not enforce matching steps on
 * caller-constructed records; child numerical/admission limits still apply.
 */
export interface IAutoMovieFluidFeatureFrame {
  /** Id of the `IAutoMovieFluidFeature` the frame belongs to. */
  feature: string;

  /** The solved fluid state, frozen at step 0 for a `static` feature. */
  readonly state: Readonly<IAutoMovieFluidState>;

  /** Frozen free-surface geometry derived from `state`, shared by reads of its step. */
  readonly surface: Readonly<IAutoMovieFluidSurface>;

  /** Every living decorative drop, sampled from `state`. */
  drops: IAutoMovieFluidDrops;
}
