import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Report an id already in the call-owned set, then add the exact id to it.
 */
export function identity(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  id: string,
  seen: Set<string>,
): void {
  if (seen.has(id))
    out.push("type", `${path}.id`, `${label} id "${id}" is duplicated`, id);
  seen.add(id);
}
