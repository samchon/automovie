import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRouteManner } from "./IAutoMovieRouteManner";

/** Shared directed route topology connecting portals across spaces. */
export interface IAutoMovieEnvironmentRouteGraph {
  /** Declared and constructed portals. Touching boundaries imply no link. */
  readonly portals: readonly IAutoMovieEnvironmentRouteGraph.IPortal[];

  /** Permitted directions. A two-way passage has two arcs. */
  readonly links: readonly IAutoMovieEnvironmentRouteGraph.ILink[];
}

/** Explicit portal seams and directed connector arcs between spaces. */
export namespace IAutoMovieEnvironmentRouteGraph {
  /** Endpoint at a usable section. Both ends of a stair flight have ids. */
  export interface IPortal {
    /** Environment-relative endpoint path. */
    readonly id: string;

    /** Layer meeting this endpoint. */
    readonly spaceId: string;

    /** Source of the clear section. */
    readonly kind: "opening" | "landing" | "path" | "stair" | "stop";

    /** Threshold to world at rest in metres, local +X across the opening. */
    readonly frame: IAutoMovieRigidTransform;

    /** Clear width before agent erosion in metres. */
    readonly width: number;

    /** Clear height in metres, null for open sky. */
    readonly height: number | null;
  }

  /** A connector has geometry here and availability on the motion clock. */
  export interface ILink {
    /** Stable connector identity, including the travel between two stops of a carrier. */
    readonly connectorId: string;

    /** Departure portal id. */
    readonly from: string;

    /** Arrival portal id. */
    readonly to: string;

    /** Traversal length in metres, including changes of height. */
    readonly length: number;

    /**
     * Nominal uninterrupted crossing time for the whole directed link, in
     * finite, nonnegative seconds on the motion clock. A request overrides
     * its opening binding, which overrides this value. When all three omit
     * the duration, the crossing uses the requested interval's length.
     *
     * @minimum 0
     */
    readonly duration?: number;

    /** Directed world centreline with ordered support and clearance changes. */
    readonly sections: readonly IAutoMovieEnvironmentRouteGraph.ISection[];

    /** Moving fixture controlling passage, null for an unconditional link. */
    readonly fixtureId: string | null;

    /**
     * Unit rotation from the departure layer's `+Y` up frame to the arrival
     * layer's `+Y` up frame. Absent, both layers share the same up direction.
     */
    readonly upTurn?: IAutoMovieQuaternion;
  }

  export interface ISection {
    readonly kind: "level" | "grade" | "tread" | "carried";
    readonly points: readonly [IAutoMovieVector3, IAutoMovieVector3, ...IAutoMovieVector3[]];
    readonly spaceId: string;
    /** One id per tread. Null for a suspended segment. */
    readonly surfaceId: string | null;
    /** World metres before erosion. Null height means open sky. */
    readonly width: number;
    readonly height: number | null;
    /** Film seconds. Null indicates no static departure gate. */
    readonly availableStart: number | null;
    /**
     * Physical support carried along this section (`"floor"`, `"holds"`,
     * `"fluid"`, `"carrier"`, or `"none"`). Absent defaults to `"carrier"` for
     * `kind: "carried"` and `"floor"` otherwise.
     */
    readonly support?: IAutoMovieRouteManner.Support;
    /**
     * Contact sites to resolve on a holds section. Omission or an empty list keeps the fixed points.
     *
     * Either every site names a distinct point index or none does. Indexed sites
     * replace only those points in the direction of travel. Unindexed sites
     * replace the entire sequence in list order.
     */
    readonly sites?: readonly IAutoMovieRouteManner.ISiteRef[];
  }
}
