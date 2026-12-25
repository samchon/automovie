import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One finding of the engine, placed from the staging. */
export type StagedFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
