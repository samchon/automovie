import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One finding of a reader of declarations. */
export type IReadingFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
