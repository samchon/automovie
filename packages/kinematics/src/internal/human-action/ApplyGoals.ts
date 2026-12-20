import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

export type ApplyGoals = (instant: Reader.IInstant, owner: Reader.ISubject) =>
  IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject>;
