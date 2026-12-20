import type {
  IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext, IAutoMovieEnvironmentDeclaration,
  IAutoMovieModel, IAutoMovieModelProducts, IAutoMovieModelPublication,
} from "@automovie/interface";

export interface IEnvironmentInput {
  readonly source: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  readonly models: ReadonlyMap<string, IEnvironmentInput.IModel>;
  readonly unavailable?: readonly string[];
}

export namespace IEnvironmentInput {
  export interface IModel {
    readonly publication: IAutoMovieModelPublication;
    readonly scene: IAutoMovieModel;
    readonly fixed: IAutoMovieModelProducts["fixedParts"];
    readonly joints: IAutoMovieModelProducts["joints"];
    readonly solids: IAutoMovieModelProducts["solids"];
    readonly poses?: ReadonlyMap<string, IModel>;
  }
}
