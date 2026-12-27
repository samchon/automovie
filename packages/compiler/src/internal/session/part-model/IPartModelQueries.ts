import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPartModelKey } from "./IPartModelKey";

/** Registered incremental queries shared by `compiler.parts`, `model`, `environment` and `staging`. */
export interface IPartModelQueries {
  readonly compile: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartCompiled | null
  >;
  readonly appearance: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModel,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModel | null
  >;
}
