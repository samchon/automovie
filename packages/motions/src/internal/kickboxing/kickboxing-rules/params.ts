import type { IAutoMovieScheduleEntry } from "@automovie/interface";

/**
 * An entry's action parameters.
 */
export function params(entry: IAutoMovieScheduleEntry): object {
  return (entry.intent.parameters?.params as object | undefined) ?? {};
}
