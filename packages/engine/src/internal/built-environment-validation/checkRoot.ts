import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/*
 * A unit root must be declared and must have no parent.
 */
export function checkRoot(
  parents: ReadonlyMap<string, string | null>,
  id: string,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (!parents.has(id))
    collector.push("type", path, `${label} "${id}" does not resolve`, id);
  else if (parents.get(id) !== null)
    collector.push("type", path, `${label} "${id}" must have no parent`, id);
}
