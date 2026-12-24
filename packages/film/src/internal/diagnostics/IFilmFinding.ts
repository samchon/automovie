import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

/** One thing that is wrong with a film or a part of it. */
export type IFilmFinding = IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>;
