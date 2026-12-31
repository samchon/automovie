import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieMedium,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";

/** Prepared region-bounded air medium and precipitation query over compiled regions (#8831). */
export interface IEnvironmentAirQuery {
  /** Split a line of sight `[from, to]` into exact ordered distance intervals with their active media and transmittance. */
  readonly intervalsAlongRay: (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    onRegionVisited?: (spaceId: string) => void,
  ) => IEnvironmentAirQuery.IRayAnswer;

  /** Answer active air medium at one world-space point (inner `inside` overrides enclosing; undeclared overlap takes earliest declared). */
  readonly mediumAt: (
    point: IAutoMovieVector3,
    onRegionVisited?: (spaceId: string) => void,
  ) => { readonly spaceId: string | null; readonly medium: IAutoMovieMedium | null };

  /**
   * Return the wall-bounded media list for a camera point (preserving `medium: null`
   * inner-room clearing and `portalReach` spill) along with each controlling region's
   * world bounds so Film/Render can populate `view.media` without recomputing bounds (#8831).
   */
  readonly mediaFor: (
    cameraPoint: IAutoMovieVector3,
  ) => readonly {
    readonly spaceId: string | null;
    readonly bounds: import("@automovie/interface").IAutoMovieWorldBounds | null;
    readonly medium: IAutoMovieMedium;
  }[];

  /** Answer falling precipitation at one world-space point (`null` when covered or under an enclosed roof). */
  readonly precipitationAt: (
    point: IAutoMovieVector3,
  ) => IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null;

  /** Ordered findings reporting any volume simplified for rendering or invalid air declarations. */
  readonly faults: readonly EnvironmentFault[];
}

export namespace IEnvironmentAirQuery {
  /** One homogeneous distance interval along a line of sight. */
  export interface IInterval {
    /** Start distance from ray origin in metres. */
    readonly start: number;
    /** End distance from ray origin in metres. */
    readonly end: number;
    /** Controlling region spaceId, or `null` in ambient air. */
    readonly spaceId: string | null;
    /** Active participating medium along `[start, end]`, or `null` for clear air. */
    readonly medium: IAutoMovieMedium | null;
  }

  /** Complete line-of-sight media split and Beer-Lambert transmittance. */
  export interface IRayAnswer {
    /** Ordered non-overlapping distance intervals covering `[0, length]`. */
    readonly intervals: readonly IInterval[];
    /** Total ray segment length in metres. */
    readonly length: number;
    /** Total transmittance `exp(-sum((scattering + absorption) * dt))` in `(0, 1]`. */
    readonly transmittance: number;
    /** Count of candidate regions visited by spatial pruning for this ray. */
    readonly regionsVisited: number;
  }
}
