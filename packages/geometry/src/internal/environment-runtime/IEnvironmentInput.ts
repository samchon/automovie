import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentSight,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModel,
  IAutoMovieModelPoseSample,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentKind } from "./IEnvironmentKind";

export interface IEnvironmentInput {
  /** Complete layout digest when no external publication is needed. */
  readonly key?: string;
  /** Posed publications by qualified placement, never by shared model. */
  readonly postures?: ReadonlyMap<string, IEnvironmentInput.IPosture>;
  readonly source: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  /** Each placed model under its `placedModelPath`. */
  readonly models: IPathTree<string, IEnvironmentInput.IModel>;
  /** Entries of which a model is missing whose finding is in the answer already. */
  readonly unavailable?: readonly string[];
  /** Resolved part placements and cut layouts, relative to the environment frame. */
  readonly parts?: readonly IEnvironmentInput.IPart[];
  readonly riding?: readonly IAutoMovieCompilerEnvironment.IRidingBinding[];
  readonly layouts?: readonly IEnvironmentInput.ILayout[];
  readonly ways?: IAutoMovieGeometryPartSpaceCompiled["ways"];
  /** Demanded sight relations declared on the environment's space hierarchy. */
  readonly spaceSights?: readonly IEnvironmentInput.ISpaceSight[];
  /** Occurrence-scoped inter-space traversal links forwarded from the environment's space hierarchy (#8813). */
  readonly spaceLinks?: readonly IAutoMovieEnvironmentSpaceLink[];
  /** Already-resolved part-space station site anchors forwarded into the environment anchor table (#8809). */
  readonly spaceStationAnchors?: readonly IAutoMovieEnvironmentAnchor[];
  /** Layout-backed space stations resolved after `environmentLayout` places furnishings and child anchors (#8809). */
  readonly spaceStations?: IAutoMovieGeometryPartSpaceCompiled["deferredStations"];
  /** Optional open registry of additional environment content kinds resolved in O(1) per entry (#8827). */
  readonly kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>;
}

export namespace IEnvironmentInput {
  export interface IPosture {
    readonly sample: IAutoMovieModelPoseSample;
    readonly frame?: IAutoMovieRigidTransform;
    /** Coordinate on the way when the placement travels with a carrier. */
    readonly slide?: number;
  }
  export interface ISpaceSight {
    readonly occurrence?: readonly string[];
    readonly activeState?: Readonly<Record<string, string>>;
    readonly demand: IAutoMovieEnvironmentSight;
    readonly segments: readonly (string | number)[];
  }
  export interface IPart {
    readonly iterations?: readonly number[];
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly frame: IAutoMovieRigidTransform;
    readonly model: IModel;
    readonly opening: boolean;
    /** Scoped cut, mount and passage site of an installed part. */
    readonly installation?: IAutoMovieGeometryPartSpaceCompiled.IOpening;
    readonly openingJoints?: readonly string[];
  }

  export interface ILayout {
    /** Local id before the part-space resolver qualified it with the occurrence path. */
    readonly definitionId?: string;
    /** Authored declaration path before placement and model publication. */
    readonly sourcePath?: readonly (string | number)[];
    readonly iterations?: readonly number[];
    readonly path: readonly string[];
    /** Already includes the layout's own frame. Changes no local entry selection. */
    readonly frame?: IAutoMovieRigidTransform;
    readonly input: IEnvironmentInput;
  }

  export interface IModel {
    readonly publication: IAutoMovieModelPublication;
    /** Key of the publication without its look. Absent, its complete key stands for it. */
    readonly structure?: () => string;
    readonly scene: IAutoMovieModel;
    readonly fixed: IAutoMovieModelProducts["fixedParts"];
    readonly joints: IAutoMovieModelProducts["joints"];
    /** How a pose sets those of them that follow others. */
    readonly laws: readonly IJointLaw[];
    readonly solids: IAutoMovieModelProducts["solids"];
    /** Public and slot-mapped control names resolved to their underlying joint id. */
    readonly controls?: Readonly<Record<string, string>>;
    /** The joint values it stands at, in a pose. */
    readonly state?: IAutoMovieModelReader.IState;
    readonly poses?: ReadonlyMap<string, IModel>;
  }
}
