import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { reviseCollection } from "./reviseCollection";

/** One root added, updated, or removed by an incremental `edit` batch. */
export interface IRootEdit {
  readonly key: string;
  readonly before?: IRoot;
  readonly after?: IRoot;
}

/**
 * Make the forest after an incremental `edit` (`add` / `update` / `remove`) in
 * O(changed roots + affected collection size) without scanning untouched roots.
 */
export function indexEditedForest(
  previous: IForest,
  roots: ReadonlyMap<string, IRoot>,
  edits: readonly IRootEdit[],
  deltaBytes: number,
  stamp: number,
): IForest {
  const changed: IRoot[] = [];
  const collections: Map<string, ICollection> = new Map(previous.collections);
  const rootGroups: Map<
    string,
    { readonly members: Map<string, IMember>; preserveIds: boolean }
  > = new Map();
  const childGroups: Map<string, Map<string, IMember>> = new Map();

  function editRootGroup(
    key: string,
    preservesIds: boolean,
  ): Map<string, IMember> {
    let group = rootGroups.get(key);
    if (group === undefined) {
      group = {
        members: new Map(previous.collections.get(key)?.members),
        preserveIds: preservesIds,
      };
      rootGroups.set(key, group);
    } else if (!preservesIds) {
      group.preserveIds = false;
    }
    return group.members;
  }

  for (let i: number = 0; i < edits.length; ++i) {
    const { before, after }: IRootEdit = edits[i]!;
    if (before !== undefined) {
      changed.push(before);
      for (const child of before.children)
        collections.delete(collectionKey(child.type, child.scope));
    }
    if (after !== undefined) changed.push(after);
    if (before !== undefined && after !== undefined) {
      const key: string = collectionKey(after.node.type);
      editRootGroup(key, true).set(after.node.id, after.node);
    } else if (after !== undefined) {
      const key: string = collectionKey(after.node.type);
      editRootGroup(key, false).set(after.node.id, after.node);
    } else if (before !== undefined) {
      const key: string = collectionKey(before.node.type);
      editRootGroup(key, false).delete(before.node.id);
    }
    if (after !== undefined) {
      for (const child of after.children) {
        const key: string = collectionKey(child.type, child.scope);
        let group: Map<string, IMember> | undefined = childGroups.get(key);
        if (group === undefined) {
          group = new Map();
          childGroups.set(key, group);
        }
        group.set(child.id, child);
      }
    }
  }

  for (const [key, { members, preserveIds }] of rootGroups) {
    if (members.size === 0) {
      collections.delete(key);
    } else if (preserveIds) {
      const prior: ICollection | undefined = previous.collections.get(key);
      collections.set(
        key,
        prior?.ids !== undefined ? { members, ids: prior.ids } : { members },
      );
    } else {
      collections.set(
        key,
        reviseCollection(previous.collections.get(key), members),
      );
    }
  }
  for (const [key, members] of childGroups)
    collections.set(
      key,
      reviseCollection(previous.collections.get(key), members),
    );

  return {
    kinds: previous.kinds,
    ...(previous.brands && { brands: previous.brands }),
    stamp,
    changedAt: advanceDurability(previous.changedAt, changed, stamp, previous.kinds),
    revision: previous.revision + 1,
    roots,
    collections,
    bytes: previous.bytes + deltaBytes,
    overlays: new Map(),
    used: 0,
  };
}

/** Make the forest that stands after an accepted full replacement. */
export function indexForest(
  previous: IForest,
  roots: ReadonlyMap<string, IRoot>,
  stamp: number,
): IForest {
  const groups: Map<string, Map<string, IMember>> = new Map();
  const changed: IRoot[] = [];
  let bytes: number = 0;
  function append(member: IMember): void {
    const key: string = collectionKey(member.type, member.scope);
    let group: Map<string, IMember> | undefined = groups.get(key);
    if (group === undefined) {
      group = new Map();
      groups.set(key, group);
    }
    group.set(member.id, member);
  }
  const priorKeys: MapIterator<string> = previous.roots.keys();
  for (const [key, root] of roots) {
    const before: IRoot | undefined = previous.roots.get(key);
    const priorKey: IteratorResult<string> = priorKeys.next();
    if (before !== root || priorKey.done || priorKey.value !== key) {
      changed.push(root);
      if (before !== undefined) changed.push(before);
    }
    bytes += root.bytes;
  }
  for (const [key, before] of previous.roots)
    if (!roots.has(key)) changed.push(before);
  // Top-level order can change across a replacement. A scoped collection belongs
  // to just one root, so only its changed owner needs to contribute children.
  const collections = new Map(previous.collections);
  const affected = new Set<IMember["type"]>();
  for (const root of changed) {
    affected.add(root.node.type);
    collections.delete(collectionKey(root.node.type));
    for (const child of root.children)
      collections.delete(collectionKey(child.type, child.scope));
  }
  const edited = new Set(changed);
  for (const root of roots.values()) {
    if (affected.has(root.node.type)) append(root.node);
    if (edited.has(root))
      for (const child of root.children) append(child);
  }
  for (const [key, members] of groups)
    collections.set(
      key,
      reviseCollection(previous.collections.get(key), members),
    );
  return {
    kinds: previous.kinds,
    ...(previous.brands && { brands: previous.brands }),
    stamp,
    changedAt: advanceDurability(previous.changedAt, changed, stamp, previous.kinds),
    revision: previous.revision + 1,
    roots,
    collections,
    bytes,
    overlays: new Map(),
    used: 0,
  };
}
