import { IAutoMovieBuiltEnvironment } from "@automovie/interface";
import type { IIndexed } from "./IIndexed";

export type Environments = ReadonlyMap<
  string,
  readonly IIndexed<IAutoMovieBuiltEnvironment>[]
>;
