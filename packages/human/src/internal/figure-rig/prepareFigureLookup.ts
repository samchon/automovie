/** The first row of each name, read only up to the farthest request made so far. */
export function prepareFigureLookup<Row>(
  rows: readonly Row[],
  nameOf: (row: Row) => string,
): (name: string) => Row | undefined {
  const seen = new Map<string, Row>();
  let next = 0;
  return (name) => {
    const known = seen.get(name);
    if (known !== undefined) return known;
    while (next < rows.length) {
      const row = rows[next++]!;
      const key = nameOf(row);
      if (!seen.has(key)) seen.set(key, row);
      if (key === name) return row;
    }
    return undefined;
  };
}
