import type { IAutoMovieNode } from "@automovie/interface";

/** Index nonroot nodes in sibling input order. */
export function indexNodeChildren(
  nodes: readonly IAutoMovieNode[],
): Map<string, string[]> {
  const map: Map<string, string[]> = new Map<string, string[]>();
  for (const n of nodes)
    if (n.parent !== null) {
      const siblings: string[] | undefined = map.get(n.parent);
      if (siblings !== undefined) siblings.push(n.id);
      else map.set(n.parent, [n.id]);
    }
  return map;
}
