import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ISelection } from "./ISelection";
import type { ISelector } from "./ISelector";

/**
 * Find the key under which a value holds a child: a field, a slot, or the row with
 * an id. Undefined when it is absent. Of several rows with that id the first one owns
 * it. That they share it is told where the rows are taken, not at each lookup.
 */
export function selectChild(
  value: unknown,
  key: string | number | ISelector,
  request: ISelection,
  work?: IAutoMovieWorkObserver,
): PropertyKey | undefined {
  work?.debit("operations");
  if (value === null || value === undefined) return undefined;
  if (typeof key !== "object")
    return Object.hasOwn(value, key) ? key : undefined;
  if (!Array.isArray(value)) return undefined;
  const rows: readonly ISelector[] = value;
  if (rows.length < 2) return rows[0]?.id === key.id ? 0 : undefined;
  // A single lookup only scans. The second one builds an index that all tests
  // and runs of the request share.
  request.names ??= new Map();
  const found: Map<string, number> | null | undefined = request.names.get(rows);
  if (found) return found.get(key.id);
  if (found === null) {
    work?.debit("operations", rows.length);
    work?.debit("traversed", 8 * rows.length);
    const index: Map<string, number> = new Map();
    for (let i: number = 0; i < rows.length; ++i) {
      const id: string | undefined = rows[i]?.id;
      if (id !== undefined && !index.has(id)) index.set(id, i);
    }
    request.names.set(rows, index);
    return index.get(key.id);
  }
  request.names.set(rows, null);
  for (let i: number = 0; i < rows.length; ++i) {
    work?.debit("operations");
    work?.debit("traversed", 8);
    if (rows[i]?.id === key.id) return i;
  }
  return undefined;
}
