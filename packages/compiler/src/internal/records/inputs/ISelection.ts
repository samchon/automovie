import type { ISelector } from "./ISelector";

/** Named lookups during one request. A null index records one linear scan. */
export interface ISelection {
  names?: Map<readonly ISelector[], Map<string, number> | null>;

  /** Nested values traced or restored during this request, by member and exact path. */
  digests?: WeakMap<object, Map<string, string>>;
}
