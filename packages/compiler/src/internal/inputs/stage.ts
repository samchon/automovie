import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../session";
import { finding } from "../diagnostics";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import { indexForest } from "./indexForest";
import { rootKey } from "./rootKey";
import { snapshotRoot } from "./snapshotRoot";

// OpenUSD ab07024aeea8 pxr/usd/sdf/layer.cpp:2488–2508. Preflight the
// entire edit against the accepted roots before publishing a new forest.
export function stage(
  prior: IForest,
  change: IAutoMovieCompilerEdit | readonly IAutoMovieDeclaration[],
): IAutoMovieResult<IForest, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null> {
  const replace: boolean = Array.isArray(change);
  const batch: IAutoMovieCompilerEdit = replace ? { add: change as readonly IAutoMovieDeclaration[] } : change as IAutoMovieCompilerEdit;
  const roots: Map<string, IRoot> = replace ? new Map() : new Map(prior.roots);
  const touched: Map<string, readonly IAutoMovieCompilerLocation[]> = new Map();
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  for (const op of ["add", "update", "remove"] as const) {
    const items: readonly Pick<IAutoMovieDeclaration, "id" | "type">[] = batch[op] ?? [];
    for (let index = 0; index < items.length; ++index) {
      const item = items[index]!;
      const key: string = rootKey(item);
      const existing: IRoot | undefined = prior.roots.get(key);
      const path: (string | number)[] = replace ? [index] : [op, index];
      const next: IRoot | undefined = op === "remove" ? undefined : snapshotRoot(prior, batch[op]![index], path, errors);
      const sources: readonly IAutoMovieCompilerLocation[] = next?.node.sources ?? existing?.node.sources ?? [];
      const first: readonly IAutoMovieCompilerLocation[] | undefined = touched.get(key)
        ?? (op === "add" && !replace ? existing?.node.sources : undefined);
      touched.set(key, sources);
      if (first !== undefined) {
        errors.push(finding("duplicate", [...path, "id"], [...first, ...sources], item.id,
          "One operation per identity", "This id is already in use.", "Update the existing declaration or use a different id."));
        continue;
      }
      if (op !== "add" && item.type !== existing?.node.type) {
        errors.push(finding("reference", [...path, "id"], sources, item.id,
          "An existing declaration", "The target does not exist in this entry.", "Select an existing target."));
        continue;
      }
      if (!next) roots.delete(key);
      else roots.set(key, existing && existing.node.type === item.type && next.node.revised <= prior.revision
        && next.positions === existing.positions ? existing : next);
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  if (roots.size === prior.roots.size) {
    const before: MapIterator<IRoot> = prior.roots.values();
    let same: boolean = true;
    for (const root of roots.values())
      if (before.next().value !== root) {
        same = false;
        break;
      }
    if (same) return { success: true, value: prior };
  }
  return { success: true, value: indexForest(prior, roots) };
}
