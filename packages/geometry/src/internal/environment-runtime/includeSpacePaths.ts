import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";

/** Merge literal paths without replacing a sibling branch or lending writable nodes to the parent. */
export function includeSpacePaths<T>(
  root: IPathTree<string, T>,
  prefix: readonly string[],
  child: IPathTree<string, T>,
): void {
  if (!child.next.size && child.value === undefined) return;
  copy(pathNode(root, prefix), child);

  function copy(target: IPathTree<string, T>, source: IPathTree<string, T>): void {
    if (source.value !== undefined) target.value ??= source.value;
    for (const [name, branch] of source.next) {
      let next: IPathTree<string, T> | undefined = target.next.get(name);
      if (!next) target.next.set(name, next = { next: new Map() });
      copy(next, branch);
    }
  }
}
