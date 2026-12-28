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
    return candidate.clean && matchesRoot(candidate, local, base.brands)
      ? candidate
      : undefined;
  }
  const existing: IRoot | undefined = base.roots.get(key);
  if (existing !== undefined && existing.clean && matchesRoot(existing, local, base.brands))
    return existing;
  // Walk existing overlays along `bound` so repeated `site.local` with unrelated bound
  // roots finds the exact live overlay `IRoot` laid on top of `bound`.
  let afterBound: IForest | undefined = base;
  for (const root of bound) {
    const at: IRoot | undefined = afterBound.roots.get(root.key);
    if (at === root) continue;
    afterBound = afterBound.overlays.get(root.content);
    if (afterBound === undefined) break;
  }
  const searchForests: readonly (IForest | undefined)[] =
    afterBound !== undefined && afterBound !== base
      ? [afterBound, base, current]
      : [base, current];
  for (const forest of searchForests) {
    if (forest === undefined) continue;
    if (forest !== base) {
      const cur: IRoot | undefined = forest.roots.get(key);
      if (
        cur !== undefined &&
        cur !== existing &&
        cur.clean &&
        matchesRoot(cur, local, base.brands)
      )
        return cur;
    }
    for (const over of forest.overlays.values()) {
      const overlaid: IRoot | undefined = over.roots.get(key);
      if (
        overlaid !== undefined &&
        overlaid !== existing &&
        overlaid.clean &&
        matchesRoot(overlaid, local, base.brands)
      )
        return overlaid;
    }
  }
  return undefined;
}
