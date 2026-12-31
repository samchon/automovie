import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieEnvironmentMechanism,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieEnvironmentSupport,
  IAutoMovieEnvironmentTrack,
  IAutoMovieHeightRule,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieSpaceLayer,
  IAutoMovieSurface,
  IAutoMovieVector3,
  IAutoMovieWallMount,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IPathTree } from "../path-tree/IPathTree";
import type { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IHollowedMatter } from "./IHollowedMatter";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import type { reconcileTerrainBorders } from "./reconcileTerrainBorders";

export interface IEnvironmentState {
  readonly layout: IAutoMovieCompiledEnvironment;
  readonly anchors: IAutoMovieEnvironmentAnchor[];
  readonly patches: IEnvironmentState.IPatch[];
  /** The grounds of the placed models, which move with them. */
  readonly grounds: IEnvironmentState.IGround[];
  readonly collisions: IAutoMovieEnvironmentCollisionShape[];
  /** A local definition's readers for measuring the same solids at other frames. */
  readonly shapeBounds?: ReadonlyMap<
    IAutoMovieEnvironmentCollisionShape["geometry"],
    ReturnType<typeof preparePhysicalShapeBoundsFromFrame>
  >;
  /** The name of the collision shapes by their content. */
  readonly worldKey: string;
  readonly lights: IAutoMovieEnvironmentLightSet.IEmitter[];
  readonly sets: IAutoMovieEnvironmentLightSet[];
  readonly drawings: IAutoMovieCompilerEnvironment.IDraw[];
  /** Generated material ids whose appearance comes from the building's own finish. */
  buildingFinish?: Map<string, true>;
  readonly terrain: IEnvironmentState.ITerrain[];
  readonly instances: IAutoMovieCompilerEnvironment.IInstances[];
  /** Drawn rest models for instanced prototypes, keyed by publication key. */
  readonly instanceModels?: { readonly key: string; readonly model: IAutoMovieModel }[];
  readonly props: IAutoMoviePropSpec[];
  /** Exact landing space of each qualified anchor, retained for passage edits. */
  readonly landings?: Map<string, string>;
  /** The outlines of each room's floor from the room's anchor, retained by an entry laid out alone. */
  readonly interiors?: Map<string, IAutoMovieVector3[][]>;
  /** The outlines in the world that a ground can grade around, by entry, retained by an entry laid out alone. */
  readonly footprints?: Map<string, { boundary: IAutoMovieVector3[]; holes: IAutoMovieVector3[][] }[]>;
  /** The box of each placed scene in its own frame, by placement, from which a turned one is bounded. */
  readonly extents?: Map<string, IAutoMovieModelProducts.IExtent>;
  readonly fixtures: IPathTree<string, IEnvironmentState.IFixture>;
  /** Thickness of the wall in which the middle of each opening lies, metres, by the opening's path. */
  readonly hosts: IPathTree<string, number>;
  readonly tracks: IPathTree<string, IAutoMovieEnvironmentTrack>;
  readonly portals: IAutoMovieEnvironmentRouteGraph.IPortal[];
  readonly links: IAutoMovieEnvironmentRouteGraph.ILink[];
  readonly layers: IAutoMovieSpaceLayer[];
  readonly rooms: {
    readonly spaceId: string;
    readonly faces: readonly IRoomFace[];
    readonly openSides?: readonly IRoomOpenSide[];
  }[];
  /** Compiled enclosed or partially open region records for spatial containment, overlap and acoustic queries. */
  readonly regions?: IEnvironmentRegionRecord[];
  /** Declared inter-space traversal links retained for instant moving-port and control-range route queries (#8813). */
  readonly spaceLinks?: IAutoMovieEnvironmentSpaceLink[];
  readonly mounts: IAutoMovieWallMount[];
  readonly sweeps: IEnvironmentState.ISweeps;
  readonly mechanism: IEnvironmentState.IMechanism;
  /** Evaluated sight answers when declared sights exist; omitted when none are declared. */
  readonly sights?: readonly IAutoMovieCompilerEnvironment.ISight[];
  /** Compiled shared water bodies for ground, route wading, buoyancy, and underwater camera media (#8829). */
  readonly waters?: ICompiledWaterBody[];
  /** Compiled hollowed ground/matter results for terrain or mass entries declaring `hollows` (#8838). */
  readonly hollows?: Omit<IHollowedMatter, "floorAt" | "faults">[];
  /** Border feature continuations across adjacent terrain parcels (#8816). */
  readonly borderContinuations?: reconcileTerrainBorders.IContinuation[];
}

export namespace IEnvironmentState {
  export interface IFixture extends IAutoMovieEnvironmentMechanism {
    /** Centred width in metres at the opening anchor, zero when shut. */
    readonly passageWidth?: number;
  }

  /** The joints of the things that couplings tie and of the cars, and what they follow. */
  export interface IMechanism {
    readonly joints: IJoint[];
    readonly laws: IJointLaw[];
    readonly slides: ISlide[];

    /** The carriers and their stops, by which a state moves the cars. */
    readonly ways: { readonly path: IAutoMovieEnvironmentAnchor["path"] }[];
  }

  export interface IJoint extends Pick<IAutoMovieModelProducts.IJoint, "axes"> {
    /** Its name among those of the place. */
    readonly id: string;
    readonly thing: IAutoMovieEnvironmentAnchor["path"];
    readonly joint: string;

    /** Where it stands as declared. */
    readonly rest: readonly number[];

    /** Whether its own model drives it, so that no state of the model names it. */
    readonly driven: boolean;
  }

  /** A car on its way. */
  export interface ISlide extends Pick<
    IAutoMovieEnvironmentCarrier,
    "way" | "level"
  > {
    /** The joint that says how far it is along it. */
    readonly id: string;

    /** Its placement, with the joints that it stands at as declared. */
    readonly car: IAutoMovieEnvironmentAnchor["path"];
    readonly state: IAutoMovieModelReader.IState;

    /** The frame of the way in the world, and that of the car where it runs on it. */
    readonly frame: IAutoMovieRigidTransform;
    readonly offset: IAutoMovieRigidTransform;
  }

  export interface ISweeps {
    readonly leaves: {
      placement: string; leaf: IOpeningLeaf; frame: IAutoMovieRigidTransform;
      /** The leaves that carry it, the nearest first, each in its frame at rest. */
      carriers?: readonly { readonly leaf: IOpeningLeaf; readonly frame: IAutoMovieRigidTransform }[];
      /** The placements of the walls that hold it, whose pieces lie below them. It slides into these or lies on them. */
      within?: readonly string[];
    }[];
    /** The solids that a leaf can meet, where one placement may have several; `box` is `null` for one of another form. */
    readonly obstacles: { node: string; bounds: IAutoMovieWorldBounds; box: IAutoMoviePhysicalShapeBox | null }[];
  }
  export interface ITerrain {
    readonly placement: string;
    readonly frame: IAutoMovieRigidTransform;
    readonly rule: IAutoMovieHeightRule.IGraded;
    readonly finish: IAutoMovieEnvironmentFinish;
    /** Clipped paths without an authored finish, for border matching only. */
    readonly pathFaces?: ITerrain["faces"];
    readonly faces: {
      name: string;
      finish: IAutoMovieEnvironmentFinish | null;
      pieces: IAutoMovieVector3[][];
    }[];
  }
  /** A ground of a placed model, before it is laid in the world. */
  export interface IGround extends Pick<IPatch, "walkable" | "depth"> {
    readonly entryId: string;
    readonly spaceId: string;

    /** The surface, in the frame of the model or in that of its site. */
    readonly surface: IAutoMovieSurface;

    /** The site whose area it is, and which carries it; absent for one stated in the model's space. */
    readonly site?: string;
  }
  export interface IPatch {
    readonly layerFrame?: IAutoMovieRigidTransform;
    readonly support: IAutoMovieEnvironmentSupport;
    readonly rule: IAutoMovieHeightRule;
    readonly walkable: boolean;
    readonly finish: boolean;
    readonly headroom?: number;
    /** Metres that it is solid below its face; absent for the earth, which has no end. */
    readonly depth?: number;
    /** The one way over it in world XZ, of any length; absent where both are open. */
    readonly onward?: IAutoMovieEnvironmentPlanPoint;
  }
}
