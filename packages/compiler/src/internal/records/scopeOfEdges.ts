import type { IEdge } from "./IEdge";
import type { IReadScope } from "./IReadScope";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";

/** Cap per-record scope checks to a small constant so O(1) validation never degrades into a scan. */
const MAX_SCOPE_ENTRIES: number = 16;

/**
 * Summarize the transitive root and unrooted-collection identities that a record
 * read from `forest`, or `null` when inline overlays, borrowed views, or wide
 * dependency fan-out require standard ordered edge verification.
 */
export function scopeOfEdges(
  store: IStore,
  edges: readonly IEdge[],
  forest: IForest,
): IReadScope | null {
  if (edges.length === 0) return null;
  const rootKeys: Set<string> = new Set();
  const collectionKeys: Set<string> = new Set();
  for (let i: number = 0; i < edges.length; ++i) {
    const edge: IEdge = edges[i]!;
    if (edge.inner.length > 0) return null;
    if (edge.type === "input") {
      if (edge.root !== undefined) rootKeys.add(edge.root);
      else collectionKeys.add(edge.collection);
    } else {
      if (edge.borrowed) return null;
      if (edge.record.edges.length === 0) continue;
      const child: IReadScope | null = edge.record.scope;
      if (child === null) return null;
      for (let j: number = 0; j < child.roots.length; ++j)
        rootKeys.add(child.roots[j]![0]);
      for (let j: number = 0; j < child.collections.length; ++j)
        collectionKeys.add(child.collections[j]![0]);
    }
    if (rootKeys.size + collectionKeys.size > MAX_SCOPE_ENTRIES) return null;
  }
  const identify = (item: object | undefined): number => {
    if (item === undefined) return 0;
    let id: number | undefined = store.identities.get(item);
    if (id === undefined) {
      id = ++store.nextIdentity;
      store.identities.set(item, id);
    }
    return id;
  };
  return {
    roots: Array.from(rootKeys, (key) => [key, identify(forest.roots.get(key))] as const),
    collections: Array.from(
      collectionKeys,
      (key) => [key, identify(forest.collections.get(key))] as const,
    ),
  };
}
