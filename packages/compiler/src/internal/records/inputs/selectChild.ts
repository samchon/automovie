import type { ISelection } from "./ISelection";
import type { ISelector } from "./ISelector";

/**
 * Find the key under which a value holds a child: a field, a slot, or the row with
 * an id. Undefined when it is absent, and -1 when several rows have that id.
 */
export function selectChild(
  value: unknown,
  key: string | number | ISelector,
  request: ISelection,
): PropertyKey | undefined {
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
    const index: Map<string, number> = new Map();
    for (let i: number = 0; i < rows.length; ++i) {
      const id: string | undefined = rows[i]?.id;
      if (id !== undefined) index.set(id, index.has(id) ? -1 : i);
    }
    request.names.set(rows, index);
    return index.get(key.id);
  }
  request.names.set(rows, null);
  let index: number | undefined;
  for (let i: number = 0; i < rows.length; ++i)
    if (rows[i]?.id === key.id) {
      if (index !== undefined) return -1;
      index = i;
    }
  return index;
}
