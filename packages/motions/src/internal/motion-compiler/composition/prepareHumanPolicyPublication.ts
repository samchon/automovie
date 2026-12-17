/**
 * Compile the owned policy's object links once. A publication clones only
 * selected roots and their descendants. Slot identity preserves aliases
 * across fields, including cycles, without revisiting declaration metadata.
 */
export function prepareHumanPolicyPublication(
  policy: object,
): (() => <T>(value: T) => T) | undefined {
  interface Row {
    readonly index: number;
    readonly template: object;
    readonly dictionary: boolean;
    readonly links: [key: string, child: Row][];
  }
  const values: unknown[] = Object.values(policy);
  if (
    !values.some((value: unknown): boolean => typeof value === "object" && value !== null)
  )
    return undefined;
  const rows: Map<object, Row> = new Map();
  function register(source: object): Row {
    const known: Row | undefined = rows.get(source);
    if (known !== undefined) return known;
    // Snapshots contain dense arrays and plain data properties. Spreading
    // creates own properties even for a dictionary key named "__proto__".
    const template: object = Array.isArray(source)
      ? source.slice()
      : { ...source };
    const row: Row = {
      index: rows.size,
      template,
      dictionary: Object.getPrototypeOf(source) === null,
      links: [],
    };
    rows.set(source, row);
    return row;
  }
  // Count fields, not identities. Even two fields naming the very same
  // table need a shared result within their publication.
  let fields: number = 0;
  for (const value of values)
    if (typeof value === "object" && value !== null) {
      ++fields;
      register(value);
    }
  // Iterating the map also visits descendants as each new identity is added.
  for (const row of rows.values())
    for (const [key, value] of Object.entries(row.template))
      if (typeof value === "object" && value !== null)
        row.links.push([key, register(value)]);
  function allocate({ template, dictionary }: Row): object {
    if (Array.isArray(template)) return template.slice();
    return dictionary ? { __proto__: null, ...template } : { ...template };
  }
  if (fields === 1) {
    // One structured field has only two outcomes: a live override bypasses
    // the copier, or the entire graph is needed. Fix the copy order here.
    // Allocating before wiring also handles repeated and cyclic children.
    const layout: Row[] = [...rows.values()];
    const parents: Row[] = layout.filter(
      (row: Row): boolean => row.links.length !== 0,
    );
    function detached<T>(value: T): T;
    function detached(value: unknown): unknown {
      if (value === null || typeof value !== "object") return value;
      if (layout.length === 1 && parents.length === 0)
        return allocate(layout[0]!);
      const copies: object[] = layout.map(allocate);
      for (const row of parents)
        for (const [key, child] of row.links)
          Reflect.set(copies[row.index]!, key, copies[child.index]);
      return copies[0]!;
    }
    return () => detached;
  }
  // Several fields can select overlapping subgraphs in either order.
  return function publication(): <T>(value: T) => T {
    let copies: object[] | undefined;
    return copy;

    function copy<T>(value: T): T;
    function copy(value: unknown): unknown {
      if (value === null || typeof value !== "object") return value;
      const root: Row = rows.get(value)!;
      const prior: object | undefined = copies?.[root.index];
      if (prior !== undefined) return prior;
      const result: object = allocate(root);
      (copies ??= [])[root.index] = result;
      if (root.links.length === 0) return result;
      const queue: Row[] = [root];
      for (const row of queue) {
        const target: object = copies[row.index]!;
        for (const [key, child] of row.links) {
          if (copies[child.index] === undefined) {
            copies[child.index] = allocate(child);
            if (child.links.length !== 0) queue.push(child);
          }
          Reflect.set(target, key, copies[child.index]);
        }
      }
      return result;
    }
  };
}
