import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** The errors of an answer in which a test expects something to be wrong. It may have a value all the same. */
export function refuseStaged<Value>(
  answer: IAutoMovieStagingResult<Value, unknown>,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  if (!answer.success) return answer.errors;
  throw new Error("The request was answered without an error.");
}
