import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

/** Carry earlier findings through the last read, including a refused read. */
export function withGeometryWarnings<T>(
  earlier: readonly IAutoMovieGeometryError[] | undefined,
  last: IAutoMovieResult<T, IAutoMovieGeometryError, null>,
): IAutoMovieResult<T, IAutoMovieGeometryError, null> {
  if (earlier === undefined || earlier.length === 0) return last;
  return { ...last, warnings: [...earlier, ...(last.warnings ?? [])] };
}
