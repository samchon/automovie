import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";

/**
 * Resolve placed model names in one environment read. Remember both
 * shadows and misses at each exact scope, never the occurrence's findings.
 */
export function prepareModelAddress() {
  const members: IPathTree<string, boolean> = { next: new Map() };
  return (
    target: string, id: string, chain: readonly IAutoMovieCompilerOwner[],
    exact: boolean, contains: (
      scope: readonly IAutoMovieCompilerOwner[],
    ) => boolean,
  ): readonly IAutoMovieCompilerOwner[] | undefined => {
    for (let n = chain.length; n >= 0; --n) {
      const path = chain.slice(0, n);
      const known = pathNode(members, [target, id, ...ownerPath(path)]);
      known.value ??= contains(path);
      if (known.value) return path;
      if (exact) break;
    }
    return undefined;
  };
}
