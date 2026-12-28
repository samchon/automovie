import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
} from "@automovie/interface";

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
}

export namespace IEnvironmentInput {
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
