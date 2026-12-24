import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "./IFindings";

/** Hand a value on with everything that was found on the way to it. */
export function conclude<Value>(
  value: Value,
  { errors, warnings }: IFindings,
): IFilmResult<NonNullable<Value>, Value> {
  const advice: { warnings?: IFindings["warnings"] } = warnings.length
    ? { warnings }
    : {};
  return value !== null && value !== undefined && !errors.length
    ? { success: true, value, ...advice }
    : { success: false, value, errors, ...advice };
}
