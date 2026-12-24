import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** The findings of an answer that a test expects to be refused. */
export function refuseStaged<Value>(
  answer: IAutoMovieStagingResult<Value>,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  if (!answer.success) return answer.errors;
  throw new Error("The request was answered instead of refused.");
}
