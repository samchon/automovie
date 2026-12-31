import type { IAutoMovieCompilerOwner, IAutoMovieDeclaration } from "@automovie/interface";

import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import type { InputKinds } from "./inputs/InputKinds";
import { matchesRoot } from "./inputs/matchesRoot";
import type { measureEdit } from "./inputs/measureEdit";
import { rootKey } from "./inputs/rootKey";

/** Find a clean match or the last version whose unchanged fields an edit can keep. */
export function matchLocalRoot(
  base: IForest,
  bound: readonly IRoot[],
  local: IAutoMovieDeclaration,
  known: InputKinds,
  owner: IAutoMovieCompilerOwner,
  current?: IForest,
  meter?: ReturnType<typeof measureEdit>,
): { readonly forest: IForest; readonly key?: string; readonly match?: IRoot } {
  if (typeof owner.type !== "string" || typeof owner.id !== "string")
    return { forest: base };
  const key: string = rootKey(base.kinds, owner);
  let after: IForest | undefined = base;
  for (const root of bound) {
    meter?.debit("dependencies");
    if (after.roots.get(root.key) === root) continue;
    const latest: IForest | undefined = after.overlays.get(root.key);
    const prior: IRoot | undefined = latest?.roots.get(root.key);
    after = prior === root || (prior && prior.content === root.content)
      ? latest
      : latest && after.overlays.get("#" + root.content);
    if (!after) break;
  }
  const forest = after?.overlays.get(key) ?? base.overlays.get(key) ?? after ?? base;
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
  for (const root of candidates) {
    meter?.debit("dependencies");
    if (root?.clean && matchesRoot(root, local, base.brands, known, owner, meter)) return { forest, key, match: root };
  }
  return { forest, key };
}
