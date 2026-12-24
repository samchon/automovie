import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "./IFindings";
import { locateFinding } from "./locateFinding";

/**
 * Take the value of a step, and put its findings behind those of the steps before.
 *
 * @param at The entry, or the path, that plays the shot of the step. Absent, the
 *   findings stay where they are.
 */
export function gather<Value>(
  found: IFindings,
  result: IFilmResult<Value, Value | null>,
  at?: number | readonly (string | number)[],
): Value | null {
  for (const error of result.success ? [] : result.errors)
    found.errors.push(at === undefined ? error : locateFinding(at, error));
  for (const warning of result.warnings ?? [])
    found.warnings.push(at === undefined ? warning : locateFinding(at, warning));
  return result.value;
}
