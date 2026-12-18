import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelPart,
} from "@automovie/interface";

/** Lays a model's lines again between ends that moved, in place. */
export type ModelLineLayer = <Contact extends IAutoMovieAffordance>(
  parts: IAutoMovieModelPart[],
  affordances: Contact[],
) => ReadonlyMap<string, IAutoMovieCompiledModelPose.ILine>;
