import type { IAutoMovieWorldBounds } from "./IAutoMovieWorldBounds";
import type { IAutoMovieWorldLandmark } from "./IAutoMovieWorldLandmark";
import type { IAutoMovieWorldRoute } from "./IAutoMovieWorldRoute";
import type { IAutoMovieWorldSurface } from "./IAutoMovieWorldSurface";

/** What stands in a world, read by `AutoMovieGeometryWorld.inspectPlacements`. */
export namespace IAutoMovieWorldPlacement {
  /** The layout to inspect. Positions are world metres with Y up. */
  export interface IInput {
    /** What stands on a surface, each as the world box that it fills. */
    readonly bodies: readonly IBody[];

    /** Surfaces that may carry a body or lead to a landmark. */
    readonly surfaces: readonly IAutoMovieWorldSurface[];

    /** Ways that must stay free over their whole width. */
    readonly routes: readonly IAutoMovieWorldRoute[];

    /** Points that must be reached from a walkable surface or a route. */
    readonly landmarks: readonly IAutoMovieWorldLandmark[];

    /**
     * Greatest vertical distance in metres between the lowest height of a body
     * and its surface that still counts as touching. Absent, it is
     * `AutoMovieGeometrySupportTolerance`.
     *
     * @minimum 0
     */
    readonly tolerance?: number;
  }

  /** Something that stands in the world. An `IAutoMovieWorldBlock` is one. */
  export interface IBody {
    /** Stable identity, named in the findings. */
    readonly id: string;

    /** Box in the world that it fills, in metres. */
    readonly bounds: IAutoMovieWorldBounds;
  }
}
