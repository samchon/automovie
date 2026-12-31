import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";
import type { IRoomFace } from "./IRoomFace";

/** Compiled hollowed ground or solid matter cut by named `#8812` regions (#8838). */
export interface IHollowedMatter {
  /** Independent floor layers (stacked floors at the same `(x, z)` are preserved separately). */
  readonly floorLayers: readonly IHollowedMatter.IFloorLayer[];
  /** Compiled wall and ceiling boundary surfaces with separate floor/wall roughness parameters. */
  readonly surfaces: readonly IHollowedMatter.ISurface[];
  /** Declared mouth openings cut into the enclosing ground or solid matter, each with one open loop. */
  readonly mouths: readonly IHollowedMatter.IMouth[];
  /**
   * Least matter between every two hollowing regions, in declared order. The first read
   * measures the pairs that no required minimum had to measure before.
   */
  readonly separations: readonly IHollowedMatter.ISeparation[];
  /** Count of unexpected open boundary edges outside declared mouths (0 on valid hollowed solids). */
  readonly unexpectedOpenEdges: number;
  /** Ordered faults (breakthroughs outside mouths, missing hollowing regions, or intersecting regions). */
  readonly faults: readonly EnvironmentFault[];
  /**
   * Query floor elevation and owning layer at `(x, y, z)` using a per-region spatial index
   * so queries in one gallery/duct read zero triangles of distant regions (#8838).
   */
  readonly floorAt: (
    point: IAutoMovieVector3,
    onTriangleRead?: (spaceId: string) => void,
  ) => IHollowedMatter.IFloorSample | null;
}

export namespace IHollowedMatter {
  /** One floor triangle indexed within a single hollowing region. */
  export interface ITriangle {
    readonly a: IAutoMovieVector3;
    readonly b: IAutoMovieVector3;
    readonly c: IAutoMovieVector3;
  }

  /** One published floor layer belonging to a hollowing region (supports stacked levels). */
  export interface IFloorLayer {
    readonly spaceId: string;
    readonly bounds: IAutoMovieWorldBounds;
    readonly triangles: readonly ITriangle[];
    readonly roughness: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null;
  }

  /** One published wall or ceiling boundary surface with its own roughness band. */
  export interface ISurface {
    readonly spaceId: string;
    readonly face: IRoomFace;
    readonly triangles: readonly ITriangle[];
    readonly roughness: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null;
  }

  /** One mouth opening where a hollowing region meets the host ground/matter boundary. */
  export interface IMouth {
    readonly id: string;
    readonly spaceId: string;
    readonly openLoops: number;
    readonly center: IAutoMovieVector3;
  }

  /** Measured matter thickness between two nearby or crossing hollowing regions. */
  export interface ISeparation {
    readonly firstSpaceId: string;
    readonly secondSpaceId: string;
    /** Minimum clear thickness of matter separating the two regions in metres. */
    readonly thicknessMeters: number;
    /** World-space point midway between the two closest faces/bounds. */
    readonly at: IAutoMovieVector3;
  }

  /** Result of querying a stacked floor layer at one world point. */
  export interface IFloorSample {
    readonly spaceId: string;
    readonly height: number;
    readonly trianglesRead: number;
  }
}
