/**
 * Read the named rows of a child as its enclosing assembly holds them. A row is placed under the
 * links, frames and names of that assembly when a name first asks for it, and only once.
 *
 * @param rows The rows of the child. They stay unchanged while the assembly reads them.
 * @param place State one row in the terms of the enclosing assembly.
 */
export function prepareScopedRows<Row>(
  rows: ReadonlyMap<string, Row>,
  place: (row: Row) => Row,
): { readonly get: (name: string) => Row | undefined } {
  let placed: Map<string, Row> | undefined;
  return {
    get(name: string): Row | undefined {
      const known: Row | undefined = placed?.get(name);
      if (known !== undefined) return known;
      const row: Row | undefined = rows.get(name);
      if (row === undefined) return undefined;
      const result: Row = place(row);
      (placed ??= new Map()).set(name, result);
      return result;
    },
  };
}
