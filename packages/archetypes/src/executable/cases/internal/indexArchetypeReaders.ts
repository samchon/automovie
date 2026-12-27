/**
 * Finds the files that name each export, reading every text once.
 *
 * @param readers Texts by path.
 * @param exportNames The exports to look for.
 * @returns A reader of the paths that name an export, in the order of `readers`.
 *   With a method, only `<export>.<method>` counts.
 */
export function indexArchetypeReaders(
  readers: ReadonlyMap<string, string>,
  exportNames: ReadonlySet<string>,
): (exportName: string, method: string | null) => readonly string[] {
  const index: Map<string, Set<string>> = new Map();
  const add = (key: string, path: string): void => {
    const paths: Set<string> = index.get(key) ?? new Set();
    index.set(key, paths.add(path));
  };
  for (const [path, text] of readers)
    // The member is only looked at, so `A.B.c` names `A.B` and `B.c`.
    for (const [name, member] of text.matchAll(/\w+(?=(?:\.(\w+))?)/g)) {
      if (!exportNames.has(name)) continue;
      add(name, path);
      if (member !== undefined) add(`${name}.${member}`, path);
    }
  return (exportName, method) => [
    ...(index.get(method === null ? exportName : `${exportName}.${method}`) ??
      []),
  ];
}
