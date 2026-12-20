import type { ISelection } from "./ISelection";
import type { ISelector } from "./ISelector";

export function selectChild(
  value: unknown, key: string | number | ISelector, request: ISelection,
): PropertyKey | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof key !== "object") return Object.hasOwn(value, key) ? key : undefined;
  if (!Array.isArray(value)) return undefined;
  const rows: readonly ISelector[] = value;
  if (rows.length < 2) return rows[0]?.id === key.id ? 0 : undefined;
  // A single lookup only scans. On the second, share the index between
  // verification and execution for this immutable request snapshot.
  request.names ??= new Map();
  const found = request.names.get(rows);
  if (found) return found.get(key.id);
  if (found === null) {
    const index = new Map<string, number>();
    for (let i = 0; i < rows.length; ++i) {
      const id = rows[i]?.id;
      if (id !== undefined) index.set(id, index.has(id) ? -1 : i);
    }
    request.names.set(rows, index);
    return index.get(key.id);
  }
  request.names.set(rows, null);
  let index: number | undefined;
  for (let i = 0; i < rows.length; ++i)
    if (rows[i]?.id === key.id) {
      if (index !== undefined) return -1;
      index = i;
    }
  return index;
}
