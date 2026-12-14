import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** Report an identity that repeats one of its earlier siblings'. */
export function validateSoftIdentity(
  out: IAutoMovieViolationAppendSink,
  path: string,
  label: string,
  id: string,
  earlier: readonly string[],
): void {
  if (earlier.includes(id))
    out.push("type", `${path}.id`, `${label} id "${id}" is duplicated`, id);
}
