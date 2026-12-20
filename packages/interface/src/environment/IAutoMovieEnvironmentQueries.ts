import type { IAutoMovieSpaceObservationStation } from "../architecture/IAutoMovieSpaceObservationStation";
import type { IAutoMovieCompilerSelection } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMoviePropSpec } from "../harness/IAutoMoviePropSpec";
import type { IAutoMovieModel } from "../model";
import type { IAutoMovieWorldBounds } from "../production/scene/IAutoMovieWorldBounds";
import type { AutoMovieEnvironmentFindingKind } from "./AutoMovieEnvironmentFindingKind";
import type { IAutoMovieCompiledEnvironment } from "./IAutoMovieCompiledEnvironment";
import type { IAutoMovieEnvironmentAnchor } from "./IAutoMovieEnvironmentAnchor";
import type { IAutoMovieEnvironmentCollisionShape } from "./IAutoMovieEnvironmentCollisionShape";
import type { IAutoMovieEnvironmentCollisionWorld } from "./IAutoMovieEnvironmentCollisionWorld";
import type { IAutoMovieEnvironmentFixture } from "./IAutoMovieEnvironmentFixture";
import type { IAutoMovieEnvironmentGround } from "./IAutoMovieEnvironmentGround";
import type { IAutoMovieEnvironmentLightSet } from "./IAutoMovieEnvironmentLightSet";
import type { IAutoMovieEnvironmentReader } from "./IAutoMovieEnvironmentReader";
import type { IAutoMovieEnvironmentRouteGraph } from "./IAutoMovieEnvironmentRouteGraph";
import type { IAutoMovieEnvironmentSupport } from "./IAutoMovieEnvironmentSupport";
import type { IAutoMovieEnvironmentTrack } from "./IAutoMovieEnvironmentTrack";
import type { IAutoMovieEnvironmentWalkable } from "./IAutoMovieEnvironmentWalkable";
import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";
import type { IAutoMovieSetPieceSupport } from "./IAutoMovieSetPieceSupport";
import type { IAutoMovieWallMount } from "./IAutoMovieWallMount";
import type { IAutoMovieEnvironmentDeclaration } from "./declaration/IAutoMovieEnvironmentDeclaration";

/** Independently tracked products. OpenUSD testPcpChanges.py:169–188 preserves unused projections. */
export interface IAutoMovieEnvironmentQueries {
  /** E6 checked placements without motion or film. Drake geometry_state.cc:435–468. */
  readonly compile: IAutoMovieEnvironmentQueries.IRead<
    string | IAutoMovieEnvironmentDeclaration | IAutoMovieCompilerSelection<"environment">,
    IAutoMovieCompiledEnvironment
  >;

  /** Named rest frame. SDFormat FrameSemantics.cc:1745–1783. */
  readonly anchor: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.INamed,
    IAutoMovieEnvironmentAnchor
  >;

  /** O3DE TerrainSystemTest.cpp:362–414. A valid uncovered point returns null. */
  readonly ground: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.IGround,
    IAutoMovieEnvironmentGround | null
  >;

  /** Supporting faces in declaration order. OSM2World AttachmentConnector.java:86–105. */
  readonly supports: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.ISupports,
    readonly IAutoMovieEnvironmentSupport[]
  >;

  /** One eroded layer and its clear portals. RecastFilter.cpp:176–201. */
  readonly walkable: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.IWalkable,
    IAutoMovieEnvironmentWalkable
  >;

  /** Directed topology, independent of agent size. libOpenDRIVE OpenDriveMap.cpp:1233–1259. */
  readonly routeGraph: IAutoMovieEnvironmentQueries.IProduct<IAutoMovieEnvironmentRouteGraph>;

  /** One shared rest index. Drake geometry_state.cc:435–468. */
  readonly collisionWorld: IAutoMovieEnvironmentQueries.IProduct<IAutoMovieEnvironmentCollisionWorld>;

  /**
   * Stable candidate order including touching bounds. Compare complete shapes
   * and frames when backdating. Physics performs the actual test.
   * Jolt QuadTree.cpp:1137–1188 and AABox.h:164–168.
   */
  readonly collisionWithin: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.IWithin,
    readonly IAutoMovieEnvironmentCollisionShape[]
  >;

  /** Named rest mechanism. SDFormat FrameSemantics.cc:1745–1783. */
  readonly fixture: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.INamed,
    IAutoMovieEnvironmentFixture
  >;

  /** Track and stop distances. Godot curve.cpp:1927–1962. */
  readonly track: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.INamed,
    IAutoMovieEnvironmentTrack
  >;

  /** Named sets in declaration order. Blender sequencer render.cc:1429–1437. */
  readonly lightSets: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMovieEnvironmentLightSet[]>;

  /** Include generated terrain and construction in addition to placed models. */
  readonly display: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMovieEnvironmentQueries.IDraw[]>;

  /** Resolve inspection views against rest obstacles in the selected space. */
  readonly stations: IAutoMovieEnvironmentQueries.IRead<
    { readonly environment: IAutoMovieEnvironmentQueries.IKey; readonly spaceId: string },
    readonly IAutoMovieSpaceObservationStation[]
  >;

  /** Checked prop occurrences in placement order. */
  readonly props: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMoviePropSpec[]>;

  /** Wall attachments. OSM2World AttachmentConnector.java:86–105. */
  readonly mounts: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMovieWallMount[]>;

  /** One bearing assessment per placement, including an intentional suspension. */
  readonly supportReport: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMovieSetPieceSupport[]>;

  /** Full opening sweeps against set pieces, ordered by opening then occurrence. */
  readonly clearances: IAutoMovieEnvironmentQueries.IProduct<readonly IAutoMovieOpeningClearance[]>;

  /** Bind only the requested layers and anchors to the current snapshot. */
  readonly prepare: IAutoMovieEnvironmentQueries.IRead<
    IAutoMovieEnvironmentQueries.IPrepare,
    IAutoMovieEnvironmentReader
  >;
}

/** Structural keys retain occurrence identity independently of content. */
export namespace IAutoMovieEnvironmentQueries {
  /** Rest model with meshes, materials and images in this placement's frame. */
  export interface IDraw {
    readonly placement: string;
    readonly model: IAutoMovieModel;
  }

  /** A retained compilation is never looked up again by its authored id. */
  export type IKey = string | IAutoMovieCompiledEnvironment | IAutoMovieCompilerSelection<"environment">;

  /** A requested anchor, mechanism or ride in the environment. */
  export interface INamed {
    readonly environment: IKey;
    /** Scoped occurrence path. */
    readonly path: IAutoMovieEnvironmentAnchor["path"];
  }

  /** World point in an identified layer. */
  export interface IGround extends IAutoMovieEnvironmentGround.IPoint {
    readonly environment: IKey;
  }

  /** Only the requested kind and layer participate in this projection. */
  export interface ISupports {
    readonly environment: IKey;
    /** Compiled space id. */
    readonly spaceId: string;

    /** Omission requests every support kind. */
    readonly kind?: IAutoMovieEnvironmentSupport["kind"];
  }

  /** Recast.h:243–254 reads the agent dimensions separately from the mesh. */
  export interface IWalkable {
    readonly environment: IKey;
    /** Layer to erode. */
    readonly spaceId: string;

    /** Motion-supplied dimensions in metres. */
    readonly agent: IAutoMovieEnvironmentWalkable.IAgent;
  }

  /** Jolt AABox.h:164–168 includes touching faces. */
  export interface IWithin {
    readonly environment: IKey;
    /** Finite ordered world bounds of the whole query volume, in metres. */
    readonly bound: IAutoMovieWorldBounds;
  }

  /** Prepared demand for one environment. */
  export interface IPrepare extends IAutoMovieEnvironmentReader.IRequest {
    readonly environment: IKey;
  }

  /** Each operation infers its result directly from the selected member. */
  export type IRead<Key, Value> = (key: Key) => IAutoMovieResult<Value, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, null>;

  /** One projection per qualified environment. */
  export type IProduct<Value> = IRead<IKey, Value>;
}
