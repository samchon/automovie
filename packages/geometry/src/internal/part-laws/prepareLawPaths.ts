/** Index exact occurrence paths and their copy groups in publication order. */
export function prepareLawPaths<T>(
  rows: readonly T[],
  pathOf: (row: T) => readonly string[],
): (scope: readonly string[], target: string | readonly string[]) => readonly T[] {
  interface INode {
    readonly children: Map<string, INode>;
    readonly copies: Map<string, INode[]>;
    readonly rows: T[];
  }
  function node(): INode {
    return { children: new Map(), copies: new Map(), rows: [] };
  }
  const root = node();
  for (const row of rows) {
    let parent: INode = root;
    parent.rows.push(row);
    for (const name of pathOf(row)) {
      let child: INode | undefined = parent.children.get(name);
      if (!child) {
        child = node();
        parent.children.set(name, child);
        const bracket: number = name.lastIndexOf("[");
        if (bracket > 0 && name.endsWith("]")) {
          const group: string = name.slice(0, bracket);
          const siblings = parent.copies.get(group);
          if (siblings) siblings.push(child);
          else parent.copies.set(group, [child]);
        }
      }
      child.rows.push(row);
      parent = child;
    }
  }
  return (scope, target) => {
    let here: INode | undefined = root;
    for (const name of scope) here = here?.children.get(name);
    if (!here) return [];
    if (target === ".") return here.rows;
    if (typeof target === "string") {
      const literal = here.children.get(target);
      if (literal) return literal.rows;
    }
    const names: readonly string[] = typeof target === "string" ? target.split("/") : target;
    return select(here, 0);
    function select(at: INode, i: number): readonly T[] {
      if (i === names.length) return at.rows;
      const name: string = names[i]!;
      const child = at.children.get(name);
      if (child) return select(child, i + 1);
      return at.copies.get(name)?.flatMap((copy) => select(copy, i + 1)) ?? [];
    }
  };
}
