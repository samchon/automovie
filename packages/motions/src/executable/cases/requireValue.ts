import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

export function requireValue<T, E extends IAutoMovieError, F>(result: IAutoMovieResult<T, E, F>): T {
  if (!result.success) throw new AggregateError([...result.errors, ...(result.warnings ?? [])], JSON.stringify(result.errors));
  return result.value;
}
