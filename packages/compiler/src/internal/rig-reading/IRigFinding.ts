import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** A finding of the reading, at a place of the declaration that is read. */
export type IRigFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
