import type { IFilmResult } from "../binding/IFilmResult";

/**
 * Answer a caller outside film.
 *
 * The public operations fail only where there is nothing to draw. Whatever can be
 * drawn is a success, and everything that is wrong with it stands first among the
 * warnings, with its own severity.
 */
export function publish<Value>(
  result: IFilmResult<Value, Value | null>,
): IFilmResult<Value> {
  if (result.success) return result;
  const { value, errors, warnings } = result;
  return value === null
    ? { success: false, value: null, errors, ...(warnings ? { warnings } : {}) }
    : { success: true, value, warnings: [...errors, ...(warnings ?? [])] };
}
