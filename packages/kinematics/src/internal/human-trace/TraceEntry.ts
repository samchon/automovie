import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

export type TraceEntry = (
  performer: string,
  instant: Reader.IInstant,
) => Reader.ISubject | Result.IFailure<null, Finding> | undefined;
