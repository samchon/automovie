/**
 * Gives the entries of one document their names.
 *
 * glTF does not ask for distinct names, but many readers find an entry by its name. A
 * name that its table already has gets ` #2`, ` #3` in the order of the file.
 *
 * @returns A function that gives `undefined` for every entry if names are not wanted
 * @reference glTF 2.0, section 3.4 "Indices and Names", https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#indices-and-names
 */
export function createGltfNames(
  names: "source" | "none",
): (table: "node" | "mesh" | "material", name: string) => string | undefined {
  const taken: Set<string> = new Set();
  const counts: Map<string, number> = new Map();
  return (
    table: "node" | "mesh" | "material",
    name: string,
  ): string | undefined => {
    if (names === "none") return undefined;
    const key: string = `${table}/${name}`;
    let count: number = (counts.get(key) ?? 0) + 1;
    while (taken.has(suffixed(key, count))) ++count;
    counts.set(key, count);
    taken.add(suffixed(key, count));
    return suffixed(name, count);
  };
}

function suffixed(name: string, count: number): string {
  return count === 1 ? name : `${name} #${count}`;
}
