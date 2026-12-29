import type { IAutoMoviePartSpace } from "@automovie/interface";

/** Order belongs to a use of a space. Keep its ordinals separate from the literal occurrence path. */
export function preparePlacementIterations(root: IAutoMoviePartSpace) {
  const owners = new Map<IAutoMoviePartSpace, Map<string, IAutoMoviePartSpace.IChild>>();
  const members = new Map<IAutoMoviePartSpace.IChildRepeat, Map<string, number>>();
  const copies = new Map<IAutoMoviePartSpace, Map<string, Map<string, number>>>();
  return (path: readonly string[]): number[] => {
    const result: number[] = [];
    let space = root;
    for (let i = 0; i < path.length; ++i) {
      let names = owners.get(space);
      if (!names) {
        names = new Map();
        for (const child of space.children ?? []) if (!names.has(child.name)) names.set(child.name, child);
        owners.set(space, names);
      }
      const name = path[i]!;
      const child = names.get(name);
      if (!child) {
        if (i + 2 !== path.length) break;
        let byName = copies.get(space);
        if (!byName) {
          byName = new Map();
          for (const place of space.places) if (place.use.copies)
            byName.set(place.name, new Map(place.use.copies.map(({ key }, index) => [key, index])));
          copies.set(space, byName);
        }
        const ordinal = byName.get(name)?.get(path[i + 1]!);
        if (ordinal !== undefined) result.push(ordinal);
        break;
      }
      space = child.space;
      const repeat = child.repeat;
      if (!repeat) continue;
      const key = path[++i];
      if (key === undefined) break;
      if (repeat.keys) {
        let byKey = members.get(repeat);
        if (!byKey) {
          byKey = new Map();
          for (const [index, label] of repeat.keys.entries()) if (!byKey.has(label)) byKey.set(label, index);
          members.set(repeat, byKey);
        }
        const index = byKey.get(key);
        if (index !== undefined) result.push(index);
      } else {
        // Count and span expansions append a decimal ordinal after the literal prefix.
        const ordinal = Number(key.slice(repeat.keyPrefix?.length ?? 0));
        if (Number.isSafeInteger(ordinal) && ordinal >= 0) result.push(ordinal);
      }
      if (repeat.byKey && Object.hasOwn(repeat.byKey, key)) space = repeat.byKey[key]!.space ?? space;
    }
    return result;
  };
}
