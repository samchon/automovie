import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IPathTree } from "../path-tree/IPathTree";

export interface IEnvironmentInput {
  /** Complete layout digest when no external publication is needed. */
  readonly key?: string;
  readonly source: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  /** Each placed model under its `placedModelPath`. */
  readonly models: IPathTree<string, IEnvironmentInput.IModel>;
  /** Entries of which a model is missing whose finding is in the answer already. */
  readonly unavailable?: readonly string[];
  /** Resolved part placements and cut layouts, relative to the environment frame. */
  readonly parts?: readonly IEnvironmentInput.IPart[];
  readonly layouts?: readonly IEnvironmentInput.ILayout[];
  readonly ways?: IAutoMovieGeometryPartSpaceCompiled["ways"];
}

export namespace IEnvironmentInput {
  export interface IPart {
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly frame: IAutoMovieRigidTransform;
    readonly model: IModel;
    readonly opening: boolean;
  }

  export interface ILayout {
    readonly path: readonly string[];
    /** Already includes the layout's own frame. Changes no local entry selection. */
    readonly frame?: IAutoMovieRigidTransform;
    readonly input: IEnvironmentInput;
  }

  export interface IModel {
    readonly publication: IAutoMovieModelPublication;
    readonly scene: IAutoMovieModel;
    readonly fixed: IAutoMovieModelProducts["fixedParts"];
    readonly joints: IAutoMovieModelProducts["joints"];
    /** How a pose sets those of them that follow others. */
    readonly laws: readonly IJointLaw[];
    readonly solids: IAutoMovieModelProducts["solids"];
    /** The joint values it stands at, in a pose. */
    readonly state?: IAutoMovieModelReader.IState;
    readonly poses?: ReadonlyMap<string, IModel>;
  }
}
