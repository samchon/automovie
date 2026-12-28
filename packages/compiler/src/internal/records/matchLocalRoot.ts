import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import type { InputKinds } from "./inputs/collectionKind";
import { matchesRoot } from "./inputs/matchesRoot";
import { rootKey } from "./inputs/rootKey";

/** Find a clean match or the last version whose unchanged fields an edit can keep. */
export function matchLocalRoot(
  base: IForest,
  bound: readonly IRoot[],
  local: IAutoMovieDeclaration,
  known: InputKinds,
  current?: IForest,
): { readonly forest: IForest; readonly match?: IRoot } {
  if (typeof local.type !== "string" || typeof local.id !== "string")
    return { forest: base };
  const key: string = rootKey(base.kinds, local);
  let after: IForest | undefined = base;
  for (const root of bound) {
    if (after.roots.get(root.key) === root) continue;
    after = after.overlays.get(root.content);
    if (!after) break;
  }
  const forest = after?.latest?.get(key) ?? base.latest?.get(key) ?? after ?? base;
  let nearest: IRoot | undefined;
  for (let i = bound.length - 1; i >= 0; --i)
    if (bound[i]!.key === key) {
      nearest = bound[i];
      break;
    }
  const candidates = new Set<IRoot | undefined>([
    nearest,
    forest.roots.get(key),
    current?.roots.get(key),
    base.roots.get(key),
  ]);
  for (const root of candidates)
    if (root?.clean && matchesRoot(root, local, base.brands, known)) return { forest, match: root };
  return { forest };
}
