import type { IEdge } from "./IEdge";
import type { IReadScope } from "./IReadScope";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";

/** Cap per-record scope checks to a small constant so O(1) validation never degrades into a scan. */
const MAX_SCOPE_ENTRIES: number = 16;

/**
 * Summarize the transitive member, collection, and child-record identities that a
 * record read from `forest`, or `null` when inline overlays, borrowed views, or wide
 * dependency fan-out require standard ordered edge verification.
 */
export function scopeOfEdges(
  store: IStore,
  edges: readonly IEdge[],
  forest: IForest,
): IReadScope | null {
  if (edges.length === 0) return null;
  const trial = store.activeTrial;
  const memberKeys: Map<string, readonly [string, string]> = new Map();
  const collectionKeys: Set<string> = new Set();
  const childChecks: Map<IRecord, readonly [string, number, number]> = new Map();
  for (let i: number = 0; i < edges.length; ++i) {
    trial?.debit("dependencies");
    const edge: IEdge = edges[i]!;
    if (edge.inner.length > 0) return null;
    if (edge.type === "input") {
      if (edge.id !== undefined)
        memberKeys.set(`${edge.collection.length}:${edge.collection}|${edge.id}`, [
          edge.collection,
          edge.id,
        ]);
      else collectionKeys.add(edge.collection);
    } else {
      if (edge.borrowed) return null;
      if (edge.record.edges.length === 0) continue;
      const child: IReadScope | null = edge.record.scope;
      if (child === null) return null;
      const directPrior = childChecks.get(edge.record);
      if (
        directPrior !== undefined &&
        (directPrior[0] !== edge.version ||
          directPrior[1] !== edge.serial ||
          directPrior[2] !== edge.record.trace)
      )
        return null;
      childChecks.set(edge.record, [
        edge.version,
        edge.serial,
        edge.record.trace,
      ]);
      trial?.debit("dependencies", child.members.length + child.collections.length);
      for (let j: number = 0; j < child.members.length; ++j) {
        const [collection, id] = child.members[j]!;
        memberKeys.set(`${collection.length}:${collection}|${id}`, [
          collection,
          id,
        ]);
      }
      for (let j: number = 0; j < child.collections.length; ++j)
        collectionKeys.add(child.collections[j]![0]);
      for (let j: number = 0; j < child.children.length; ++j) {
        trial?.debit("dependencies");
        const [nested, version, serial, trace] = child.children[j]!;
        const prior = childChecks.get(nested);
        if (
          prior !== undefined &&
          (prior[0] !== version || prior[1] !== serial || prior[2] !== trace)
        )
          return null;
        childChecks.set(nested, [version, serial, trace]);
      }
    }
    if (memberKeys.size + collectionKeys.size + childChecks.size > MAX_SCOPE_ENTRIES)
      return null;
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
  trial?.debit("dependencies", memberKeys.size + collectionKeys.size + childChecks.size);
  const members: (readonly [string, string, number])[] = [];
  for (const [collection, id] of memberKeys.values())
    members.push([
      collection,
      id,
      identify(forest.collections.get(collection)?.members.get(id)),
    ]);
  const collections: (readonly [string, number])[] = [];
  for (const collection of collectionKeys)
    collections.push([collection, identify(forest.collections.get(collection))]);
  const children: (readonly [IRecord, string, number, number])[] = [];
  for (const [record, [version, serial, trace]] of childChecks)
    children.push([record, version, serial, trace]);
  return { members, collections, children };
}
