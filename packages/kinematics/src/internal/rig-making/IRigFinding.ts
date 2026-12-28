import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** What is wrong with a made rig, at a place of the declaration that it is made of. */
export type IRigFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
