import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPartModelKey } from "./IPartModelKey";
import type { IPartOpeningKey } from "./IPartOpeningKey";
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

  /** Measured carried content mass tables for every filled room of a part model. */
  readonly fills: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModelProducts["fills"],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts["fills"] | null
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

  /** Placed space solids whose XY bounds can overlap one named opening's passage. */
  readonly openingBlockers: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartOpeningKey,
  ) => IAutoMovieResult<
    readonly IAutoMoviePhysicalShape[],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    readonly IAutoMoviePhysicalShape[] | null
  >;
}
