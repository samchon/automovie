import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import type { IRootEdit } from "./IRootEdit";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { reviseCollection } from "./reviseCollection";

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
  admissions: IForest["admissions"] = previous.admissions,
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
    admissions,
    overlays: new Map(),
    used: 0,
  };
}
