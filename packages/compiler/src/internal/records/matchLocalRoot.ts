import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import { matchesRoot } from "./inputs/matchesRoot";
import { rootKey } from "./inputs/rootKey";

/**
 * Reuse an existing clean `IRoot` snapshot when an inline declaration matches
 * a bound local root, a base forest root, or a live overlay from the current or
 * previous request — avoiding `snapshotRoot`, deep cloning, and content SHA-256 hashing.
 */
export function matchLocalRoot(
  base: IForest,
  bound: readonly IRoot[],
  local: IAutoMovieDeclaration,
  current?: IForest,
): IRoot | undefined {
  if (typeof local.type !== "string" || typeof local.id !== "string")
    return undefined;
  const key: string = rootKey(base.kinds, local);
  for (let i: number = bound.length - 1; i >= 0; --i) {
    const candidate: IRoot = bound[i]!;
    if (candidate.key !== key) continue;
    return candidate.clean && matchesRoot(candidate, local)
      ? candidate
      : undefined;
  }
  const existing: IRoot | undefined = base.roots.get(key);
  if (existing !== undefined && existing.clean && matchesRoot(existing, local))
    return existing;
  for (const over of base.overlays.values()) {
    const overlaid: IRoot | undefined = over.roots.get(key);
    if (
      overlaid !== undefined &&
      overlaid !== existing &&
      overlaid.clean &&
      matchesRoot(overlaid, local)
    )
      return overlaid;
  }
  if (current !== undefined && current !== base) {
    const cur: IRoot | undefined = current.roots.get(key);
    if (
      cur !== undefined &&
      cur !== existing &&
      cur.clean &&
      matchesRoot(cur, local)
    )
      return cur;
    for (const over of current.overlays.values()) {
      const overlaid: IRoot | undefined = over.roots.get(key);
      if (
        overlaid !== undefined &&
        overlaid !== existing &&
        overlaid.clean &&
        matchesRoot(overlaid, local)
      )
        return overlaid;
    }
  }
  return undefined;
}
