import type { IModelRecord } from "./IModelRecord";

/**
 * Expand authored part or feature names into sorted model part ordinals without posing parts.
 *
 * @param tell Hears of each name that no part has, which selects nothing. Without it the
 *   first one throws.
 */
export function selectModelPartIndices(
  record: IModelRecord,
  ids: readonly string[] | null | undefined,
  tell: (reason: string, id: string) => void = (reason) => {
    throw new RangeError(reason);
  },
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
): readonly number[] {
  const parts = record.model.parts;
  if (ids === null || ids === undefined) {
    const all: number[] = new Array<number>(parts.length);
    for (let i: number = 0; i < parts.length; ++i) all[i] = i;
    return all;
  }
  let byFeature: ReadonlyMap<string, readonly string[]> | undefined = featureIndex;
  if (!byFeature) {
    const map: Map<string, string[]> = new Map();
    for (const { partId, source } of record.features) {
      if (source.path.length !== 1) continue;
      const root: string = source.path[0]!;
      const list: string[] | undefined = map.get(root);
      if (list) list.push(partId);
      else map.set(root, [partId]);
    }
    byFeature = map;
  }
  let byPart: ReadonlyMap<string, number> | undefined = partIndex;
  if (!byPart) {
    const map: Map<string, number> = new Map();
    for (let i: number = 0; i < parts.length; ++i) {
      const id: string = parts[i]!.id;
      if (!map.has(id)) map.set(id, i);
    }
    byPart = map;
  }
  const selected: Set<string> = new Set();
  for (const id of ids) {
    const matches: readonly string[] | undefined = byFeature.get(id);
    if (matches && matches.length > 0) {
      for (const partId of matches) selected.add(partId);
    } else selected.add(id);
  }
  const indices: number[] = [];
  for (const id of selected) {
    const index: number | undefined = byPart.get(id);
    if (index !== undefined) indices.push(index);
    else tell(`Missing part ${id}`, id);
  }
  indices.sort((a, b) => a - b);
  return indices;
}
