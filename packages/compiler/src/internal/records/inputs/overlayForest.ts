import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { reviseCollection } from "./reviseCollection";

/** Lay one root over a forest without walking the roots that it does not touch. */
export function overlayForest(
  base: IForest,
  root: IRoot,
  stamp: number,
): IForest {
  const prior: IRoot | undefined = base.roots.get(root.key);
  const roots = overlayRoots(base.roots, root);
  const edited: Map<string, Map<string, IMember>> = new Map();
  function edit(collection: string): Map<string, IMember> {
    let members: Map<string, IMember> | undefined = edited.get(collection);
    if (members === undefined) {
      members = new Map(base.collections.get(collection)?.members);
      edited.set(collection, members);
    }
    return members;
  }
  for (const child of prior?.children ??
    [])
    edit(collectionKey(child.type, child.scope)).delete(child.id);
  if (prior && prior.node.type !== root.node.type) {
    edit(collectionKey(prior.node.type)).delete(prior.node.id);
    // It took the place of a root of another kind, so it stands in the order of
    // the roots and not at the end of its collection.
    const members: Map<string, IMember> = new Map();
    for (const { node } of roots.values())
      if (node.type === root.node.type) members.set(node.id, node);
    edited.set(collectionKey(root.node.type), members);
  } else edit(collectionKey(root.node.type)).set(root.node.id, root.node);
  for (const child of root.children)
    edit(collectionKey(child.type, child.scope)).set(child.id, child);
  const collections: Map<string, ICollection> = new Map(base.collections);
  for (const [collection, members] of edited)
    if (members.size === 0) collections.delete(collection);
    else
      collections.set(
        collection,
        reviseCollection(base.collections.get(collection), members),
      );
  return {
    kinds: base.kinds,
    ...(base.brands && { brands: base.brands }),
    stamp,
    changedAt: advanceDurability(
      base.changedAt,
      prior ? [prior, root] : [root],
      stamp,
      base.kinds,
    ),
    revision: base.revision,
    roots,
    collections,
    bytes: base.bytes + root.bytes - (prior?.bytes ?? 0),
    overlays: new Map(),
    used: 0,
  };
}

/** Look up a single name directly. Only a request for the ordered list needs the full map. */
function overlayRoots(base: ReadonlyMap<string, IRoot>, root: IRoot): ReadonlyMap<string, IRoot> {
  let ordered: Map<string, IRoot> | undefined;
  const all = (): ReadonlyMap<string, IRoot> => {
    ordered ??= new Map(base).set(root.key, root);
    return ordered;
  };
  return {
    size: base.size + (base.has(root.key) ? 0 : 1),
    has: (key) => key === root.key || base.has(key),
    get: (key) => key === root.key ? root : base.get(key),
    entries: () => all().entries(),
    keys: () => all().keys(),
    values: () => all().values(),
    [Symbol.iterator]: () => all().entries(),
    forEach(callback, receiver) {
      for (const [key, value] of all()) callback.call(receiver, value, key, this);
    },
  };
}
