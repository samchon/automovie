import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { admissionBytes } from "./admissionBytes";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { orderedIndex } from "./orderedIndex";
import { reviseCollection } from "./reviseCollection";
import { rootKey } from "./rootKey";

/** Lay one root over a forest without walking the roots that it does not touch. */
export function overlayForest(
  base: IForest,
  root: IRoot,
  stamp: number,
  meter?: Parameters<typeof admissionBytes>[1],
): IForest {
  const prior: IRoot | undefined = base.roots.get(root.key);
  const roots = overlayMap(base.roots, root.key, root);
  const collections = root.children.length === 0 && !prior?.children.length &&
    (!prior || prior.node.type === root.node.type)
    ? replaceMember(base, root.node)
    : replaceTree(base, roots, root, prior);
  const findings = root.told?.length ? root.told : undefined;
  const previous = base.admissions.size ? base.admissions.get(root.key) : undefined;
  const admissions = findings || previous
    ? overlayMap(base.admissions, root.key, findings)
    : base.admissions;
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
    bytes: base.bytes + root.bytes - (prior?.bytes ?? 0) +
      (findings ? admissionBytes(findings, meter) : 0) - (previous ? admissionBytes(previous, meter) : 0),
    admissions,
    overlayRoot: root,
    overlays: new Map(),
    used: 0,
  };
}

/** Replacing an existing name in place preserves the digest of the ordered ids. */
function replaceMember(base: IForest, node: IMember): IForest["collections"] {
  const key = collectionKey(node.type);
  const old = base.collections.get(key);
  if (!old) return overlayMap(base.collections, key, { members: new Map([[node.id, node]]) });
  const before = old.members.get(node.id);
  if (before === node) return base.collections;
  const members = overlayMap(old.members, node.id, node);
  return overlayMap(base.collections, key, before && old.ids !== undefined
    ? { members, ids: old.ids }
    : { members });
}

/** Changing kind or child membership can also move declarations between collections. */
function replaceTree(
  base: IForest,
  roots: IForest["roots"],
  root: IRoot,
  prior: IRoot | undefined,
): IForest["collections"] {
  // Each scoped collection belongs to one root. Rebuild only that root's
  // children in declaration order, including removals and moves between scopes.
  const changes = new Map<string, ICollection | undefined>();
  const children = new Map<string, Map<string, IMember>>();
  for (const child of prior?.children ?? [])
    changes.set(collectionKey(child.type, child.scope), undefined);
  for (const child of root.children) {
    const key = collectionKey(child.type, child.scope);
    let members = children.get(key);
    if (!members) children.set(key, members = new Map());
    members.set(child.id, child);
  }
  for (const [key, members] of children)
    changes.set(key, reviseCollection(base.collections.get(key), members));

  let collections = base.collections;
  if (prior && prior.node.type !== root.node.type) {
    // Only a change of kind can insert a root into the middle of another group.
    const oldKey = collectionKey(prior.node.type);
    const old = base.collections.get(oldKey)!;
    changes.set(oldKey, old.members.size === 1 ? undefined : {
      members: overlayMap(old.members, prior.node.id, undefined),
    });
    const { node } = root;
    const key = collectionKey(node.type);
    const peers = base.collections.get(key)?.members;
    // Shared namespaces give the new kind one more member. Its position
    // among those peers only matters when the caller requests their order.
    const members = peers ? lazyIndex(
      peers.size + 1,
      (id) => id === node.id ? node : peers.get(id),
      () => {
        const ordered = new Map<string, IMember>();
        const positions = roots.positions;
        const at = positions?.get(root.key);
        // Replacing a root preserves its ordinal, even when its kind
        // changes. Merge it into this group without visiting other kinds.
        if (positions && at !== undefined) {
          let inserted = false;
          for (const peer of peers.values()) {
            if (!inserted && positions.get(rootKey(base.kinds, peer))! > at) {
              ordered.set(node.id, node);
              inserted = true;
            }
            ordered.set(peer.id, peer);
          }
          if (!inserted) ordered.set(node.id, node);
          return ordered;
        }
        for (const { node: other } of roots.values())
          if (other.type === node.type) ordered.set(other.id, other);
        return ordered;
      },
    ) : new Map([[node.id, node]]);
    changes.set(key, { members });
  } else collections = replaceMember(base, root.node);

  let size = collections.size;
  for (const [key, group] of changes) {
    if (collections.has(key)) {
      if (!group) --size;
    } else if (group) ++size;
  }
  return lazyIndex(size,
    (key) => changes.has(key) ? changes.get(key) : collections.get(key),
    () => {
      const ordered = new Map(collections);
      for (const [key, group] of changes)
        if (group) ordered.set(key, group);
        else ordered.delete(key);
      return ordered;
    },
  );
}

/** Look up a single name directly. Only a request for the ordered list needs the full map. */
function overlayMap<T extends object>(
  base: ReadonlyMap<string, T>,
  name: string,
  value: T | undefined,
): ReadonlyMap<string, T> {
  const present: boolean = base.has(name);
  if (present && value !== undefined && ("positions" in base || base.size === 1))
    return orderedIndex(base, new Map([[name, value]]));
  const size = base.size + Number(value !== undefined) - Number(present);
  return lazyIndex(size, (key) => key === name ? value : base.get(key), () => {
    const ordered = new Map(base);
    if (value === undefined) ordered.delete(name);
    else ordered.set(name, value);
    return ordered;
  });
}

/** Point reads of a nested overlay need only the affected groups. */
function lazyIndex<T extends object>(
  size: number,
  get: (key: string) => T | undefined,
  materialize: () => Map<string, T>,
): ReadonlyMap<string, T> {
  let ordered: Map<string, T> | undefined;
  function all(): ReadonlyMap<string, T> {
    ordered ??= materialize();
    return ordered;
  }
  return {
    size,
    has: (key) => get(key) !== undefined,
    get,
    entries: () => all().entries(),
    keys: () => all().keys(),
    values: () => all().values(),
    [Symbol.iterator]: () => all().entries(),
    forEach(callback, receiver) {
      for (const [key, value] of all()) callback.call(receiver, value, key, this);
    },
  };
}
