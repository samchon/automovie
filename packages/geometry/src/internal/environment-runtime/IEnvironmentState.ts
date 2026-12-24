import type {
  IAutoMovieSpaceLayer,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentFixture,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentSupport,
  IAutoMovieEnvironmentTrack,
  IAutoMovieHeightRule,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWallMount,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import type { IRoomFace } from "./IRoomFace";

export interface IEnvironmentState {
  readonly layout: IAutoMovieCompiledEnvironment;
  readonly anchors: IAutoMovieEnvironmentAnchor[];
  readonly patches: IEnvironmentState.IPatch[];
  readonly collisions: IAutoMovieEnvironmentCollisionShape[];
  readonly lights: IAutoMovieEnvironmentLightSet.IEmitter[];
  readonly sets: IAutoMovieEnvironmentLightSet[];
  readonly drawings: IAutoMovieCompilerEnvironment.IDraw[];
  readonly terrain: IEnvironmentState.ITerrain[];
  readonly instances: IAutoMovieCompilerEnvironment.IInstances[];
  readonly props: IAutoMoviePropSpec[];
  readonly fixtures: IPathTree<string, IAutoMovieEnvironmentFixture>;
  readonly tracks: IPathTree<string, IAutoMovieEnvironmentTrack>;
  readonly portals: IAutoMovieEnvironmentRouteGraph.IPortal[];
  readonly links: IAutoMovieEnvironmentRouteGraph.ILink[];
  readonly layers: IAutoMovieSpaceLayer[];
  readonly rooms: { readonly spaceId: string; readonly faces: readonly IRoomFace[] }[];
  readonly mounts: IAutoMovieWallMount[];
  readonly sweeps: IEnvironmentState.ISweeps;
}

export namespace IEnvironmentState {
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
    readonly faces: {
      name: string;
      finish: IAutoMovieEnvironmentFinish | null;
      pieces: IAutoMovieVector3[][];
    }[];
  }
  export interface IPatch {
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
