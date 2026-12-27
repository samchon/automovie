import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPartModelKey } from "./IPartModelKey";
import type { IPartSpaceKey } from "./IPartSpaceKey";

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

  /** Place the parts of a space and install its openings. */
  readonly space: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartSpaceKey,
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartSpaceCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartSpaceCompiled | null
  >;
}
