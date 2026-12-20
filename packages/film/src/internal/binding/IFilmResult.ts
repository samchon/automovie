import type { AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

export type IFilmResult<Value> = IAutoMovieResult<Value, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;
