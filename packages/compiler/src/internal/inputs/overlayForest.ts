import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { rootKey } from "./rootKey";

/** Overlay bound or inline roots onto an immutable forest without re-indexing unrelated roots. */
export function overlayForest(base: IForest, additions: readonly IRoot[]): IForest {
  const roots: Map<string, IRoot> = new Map(base.roots);
  const collections: Map<string, ICollection> = new Map(base.collections);
  const final: Map<string, IRoot> = new Map();
  for (const root of additions) final.set(rootKey(root.node), root);
  const dirty: Map<string, Map<string, IMember>> = new Map();
  const reordered: Set<string> = new Set();
  let bytes: number = base.bytes;

  function edit(key: string): Map<string, IMember> {
    let members: Map<string, IMember> | undefined = dirty.get(key);
    if (members === undefined) {
      members = new Map(collections.get(key)?.members);
      dirty.set(key, members);
    }
    return members;
  }

  for (const [key, root] of final) {
    const prior: IRoot | undefined = roots.get(key);
    roots.set(key, root);
    bytes += root.bytes - (prior?.bytes ?? 0);
    const nextKey: string = collectionKey(root.node.type, root.node.scope);
    if (prior) {
      for (const child of prior.children)
        edit(collectionKey(child.type, child.scope)).delete(child.id);
      const priorKey: string = collectionKey(prior.node.type, prior.node.scope);
      if (priorKey === nextKey && prior.node.id === root.node.id) {
        edit(nextKey).set(root.node.id, root.node);
      } else {
        edit(priorKey).delete(prior.node.id);
        if (collections.has(nextKey) || dirty.has(nextKey)) reordered.add(nextKey);
        else edit(nextKey).set(root.node.id, root.node);
      }
    } else {
      edit(nextKey).set(root.node.id, root.node);
    }
    for (const child of root.children)
      edit(collectionKey(child.type, child.scope)).set(child.id, child);
  }

  for (const key of reordered) {
    const members: Map<string, IMember> = new Map();
    for (const root of roots.values())
      if (collectionKey(root.node.type, root.node.scope) === key)
        members.set(root.node.id, root.node);
    dirty.set(key, members);
  }

  for (const [key, members] of dirty) {
    if (members.size === 0) {
      collections.delete(key);
      continue;
    }
    const old: ICollection | undefined = base.collections.get(key);
    const order: MapIterator<string> | undefined = old?.members.keys();
    let same: boolean = old?.members.size === members.size;
    if (same) for (const id of members.keys())
      if (order?.next().value !== id) {
        same = false;
        break;
      }
    collections.set(key, { members, revision: same ? old!.revision : base.revision });
  }

  return { revision: base.revision, roots, collections, modified: base.modified, bytes };
}
