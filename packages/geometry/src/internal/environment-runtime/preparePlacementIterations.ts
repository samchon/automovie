import type { IAutoMoviePartSpace } from "@automovie/interface";

import { prepareRepeatSelection } from "./prepareRepeatSelection";

/** Order belongs to a use of a space. Keep its ordinals separate from the literal occurrence path. */
export function preparePlacementIterations(root: IAutoMoviePartSpace, repeats = prepareRepeatSelection(root)) {
  const owners = new Map<IAutoMoviePartSpace, Map<string, number>>();
  type Place = IAutoMoviePartSpace["places"][number];
  const places = new Map<IAutoMoviePartSpace, Map<string, Place>>();
  const copies = new Map<Place, Map<string, number>>();
  return (path: readonly string[], source?: (string | number)[]): number[] => {
    const result: number[] = [];
    let space = root;
    for (let i = 0; i < path.length; ++i) {
      let names = owners.get(space);
      if (!names) {
        names = new Map();
        for (const [index, child] of (space.children ?? []).entries())
          if (!names.has(child.name)) names.set(child.name, index);
        owners.set(space, names);
      }
      const name = path[i]!;
      const index = names.get(name);
      if (index === undefined) {
        if (i + 2 !== path.length) break;
        let byName = places.get(space);
        if (!byName) {
          byName = new Map();
          for (const place of space.places)
            if (!byName.has(place.name)) byName.set(place.name, place);
          places.set(space, byName);
        }
        const place = byName.get(name);
        if (!place?.use?.copies) break;
        let byKey = copies.get(place);
        if (!byKey) {
          byKey = new Map();
          for (const [ordinal, { key }] of place.use.copies.entries())
            if (!byKey.has(key)) byKey.set(key, ordinal);
          copies.set(place, byKey);
        }
        const ordinal = byKey.get(path[i + 1]!);
        if (ordinal !== undefined) result.push(ordinal);
        break;
      }
      const child: IAutoMoviePartSpace.IChild = space.children![index]!;
      source?.push("children", index);
      space = child.space;
      const repeat = child.repeat;
      if (!repeat) {
        source?.push("space");
        continue;
      }
      const key = path[++i];
      if (key === undefined) break;
      const ordinal: number | undefined = repeats.ordinal(repeat, path, i - 1, key);
      if (ordinal === undefined) break;
      result.push(ordinal);
      const replacement = repeat.byKey && Object.hasOwn(repeat.byKey, key) ? repeat.byKey[key]?.space : undefined;
      if (replacement) {
        source?.push("repeat", "byKey", key);
        space = replacement;
      }
      source?.push("space");
    }
    return result;
  };
}
