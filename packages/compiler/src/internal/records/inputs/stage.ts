import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../../session";
import { finding } from "../../diagnostics/finding";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import { indexForest } from "./indexForest";
import { rootKey } from "./rootKey";
import { snapshotRoot } from "./snapshotRoot";

/**
 * Check a whole edit against the accepted declarations and make the forest after
 * it. An edit that changes nothing gives back the forest that was handed in.
 *
 * @reference PixarAnimationStudios/OpenUSD ab07024aeea89536be6a150ec7464fa73aaf27a2
 *   (Tomorrow Open Source Technology License 1.0), `pxr/usd/sdf/layer.cpp` lines 2488 to
 *   2508. The method is taken: an edit is checked as a whole before any of it is published.
 */
export function stage(
  prior: IForest,
  change: IAutoMovieCompilerEdit | readonly IAutoMovieDeclaration[],
  stamp: number,
): IAutoMovieResult<IForest, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null> {
  const replace: boolean = Array.isArray(change);
  const batch: IAutoMovieCompilerEdit = replace
    ? { add: change as readonly IAutoMovieDeclaration[] }
    : change as IAutoMovieCompilerEdit;
  const roots: Map<string, IRoot> = replace ? new Map() : new Map(prior.roots);
  const touched: Map<string, readonly IAutoMovieCompilerLocation[]> = new Map();
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  for (const op of ["add", "update", "remove"] as const) {
    const items: readonly Pick<IAutoMovieDeclaration, "id" | "type">[] = batch[op] ?? [];
    for (let index: number = 0; index < items.length; ++index) {
      const item: Pick<IAutoMovieDeclaration, "id" | "type"> = items[index]!;
      const key: string = rootKey(prior.kinds, item);
      const existing: IRoot | undefined = prior.roots.get(key);
      const path: (string | number)[] = replace ? [index] : [op, index];
      const next: IRoot | undefined = op === "remove"
        ? undefined : snapshotRoot(prior.kinds, prior.collections, batch[op]![index]!, path, errors);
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
      else roots.set(key, existing && unchanged(existing, next) ? existing : next);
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
  return { success: true, value: indexForest(prior, roots, stamp) };
}

/** The fields of a root hold everything inside it, and equal fields are one object. */
function unchanged(existing: IRoot, next: IRoot): boolean {
  if (existing.node.type !== next.node.type || existing.positions !== next.positions) return false;
  if (existing.node.fields.size !== next.node.fields.size) return false;
  for (const [name, field] of next.node.fields)
    if (existing.node.fields.get(name) !== field) return false;
  return true;
}
