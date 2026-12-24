import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Shared directed topology. libOpenDRIVE OpenDriveMap.cpp:1233–1259 and tests/test.cpp:168–194.
 *
 * @todo Waits for the engine to read steps and slopes from any walkable
 *   surface. Then that surface replaces the kind of connector here.
 */
export interface IAutoMovieEnvironmentRouteGraph {
  /** Declared and constructed portals. Touching boundaries imply no link. */
  readonly portals: readonly IAutoMovieEnvironmentRouteGraph.IPortal[];

  /** Permitted directions. A two-way passage has two arcs. */
  readonly links: readonly IAutoMovieEnvironmentRouteGraph.ILink[];
}

/** Explicit seams follow JuPedSim geometry_builder.cpp:325–399. */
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

    /** Directed world centreline with ordered support and clearance changes. */
    readonly sections: readonly IAutoMovieEnvironmentRouteGraph.ISection[];

    /** Moving fixture controlling passage, null for an unconditional link. */
    readonly fixtureId: string | null;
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
  }
}
