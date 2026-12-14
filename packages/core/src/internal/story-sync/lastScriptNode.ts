import type { IAutoMovieScriptNode } from "@automovie/interface";

/**
 * The last node of the screenplay tree with this id, so a repeated id reads
 * its final declaration.
 */
export function lastScriptNode(
  tree: readonly IAutoMovieScriptNode[],
  id: string,
): IAutoMovieScriptNode | undefined {
  for (let index: number = tree.length - 1; index >= 0; --index)
    if (tree[index]!.id === id) return tree[index];
  return undefined;
}
