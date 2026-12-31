import type {
  IAutoMovieErrorBase,
  IAutoMovieResult,
} from "@automovie/interface";

/** Join the warnings of a preparation to those of what was made from it. */
export function withDressingWarnings<T, Finding extends IAutoMovieErrorBase, Fallback>(
  warnings: readonly Finding[] | undefined, result: IAutoMovieResult<T, Finding, Fallback>,
): IAutoMovieResult<T, Finding, Fallback> {
  return warnings?.length
    ? { ...result, warnings: [...warnings, ...result.warnings ?? []] }
    : result;
}
