import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Preserve a refused reader's diagnostic until a selector asks for its sample. */
export function requireReader<T>(
  result: IAutoMovieResult<T, IAutoMovieConstraintError, null>,
): T {
  if (!result.success) throw new Error(result.errors[0]!.reason);
  return result.value;
}
