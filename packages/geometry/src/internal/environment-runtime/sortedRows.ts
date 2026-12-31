/** The rows of a table in the order of their names, whatever order they were filed in. */
export function sortedRows<T>(rows: ReadonlyMap<string, T>): (readonly [string, T])[] {
  return [...rows.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}
