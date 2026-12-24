import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Regions after erosion and headroom checks. RecastFilter.cpp:176–201, Clipper2 clipper.offset.cpp:455–478. */
export interface IAutoMovieEnvironmentWalkable {
  /** One addressed layer. Overlapping storeys stay independent. */
  readonly spaceId: string;

  /** Disconnected components stay separate. An empty list means no passage. */
  readonly regions: readonly IAutoMovieEnvironmentWalkable.IRegion[];
}

/** Recast.h:243–254 takes the agent dimensions from its caller. */
export namespace IAutoMovieEnvironmentWalkable {
  /**
   * A round body, which turns wherever it stands.
   *
   * A region says nothing of the turns of a longer one. The environment's `route`
   * takes such a body by its own shapes and turns it only where they find room.
   */
  export interface IAgent {
    /**
     * Horizontal radius in metres.
     *
     * @minimum 0
     */
    readonly radius: number;

    /**
     * Required upright headroom in metres. Zero requests no extra headroom.
     *
     * @minimum 0
     */
    readonly height: number;
  }

  /** One connected region in world metres. DetourNavMesh.cpp:391–426. */
  export interface IRegion {
    /**
     * Region identity within this agent's layer: the first surface of the floor. Where the floor falls
     * into several parts for this agent, `#2` and so on follows it.
     */
    readonly id: string;

    /** Erode the union across traversable seams, keeping individual availability. */
    readonly patches: readonly IAutoMovieEnvironmentWalkable.IPatch[];
    /** Crossing a finish seam does not require a new clearance radius. */
    readonly seams: readonly IAutoMovieEnvironmentWalkable.ISeam[];

    /** Eroded outer ring, with no repeated final point. */
    readonly boundary: readonly IAutoMovieVector3[];

    /** Expanded exclusion rings. */
    readonly holes: readonly (readonly IAutoMovieVector3[])[];

    /** Portal ids and traversable sections for this agent only. */
    readonly openings: readonly IAutoMovieEnvironmentWalkable.IOpening[];
  }

  /** A clear section clipped to the region. */
  export interface IOpening {
    /** Matching portal in the environment route graph. */
    readonly portalId: string;

    /** First usable world point in metres. */
    readonly from: IAutoMovieVector3;

    /** Last usable world point in metres. */
    readonly to: IAutoMovieVector3;
  }

  export interface IPatch {
    readonly surfaceId: string;
    readonly availableStart: number | null;
    readonly boundary: readonly IAutoMovieVector3[];
    readonly holes: readonly (readonly IAutoMovieVector3[])[];
  }

  export interface ISeam {
    readonly surfaces: readonly [string, string];
    readonly points: readonly IAutoMovieVector3[];
  }
}
