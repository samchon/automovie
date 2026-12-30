import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import type { IRootEdit } from "./IRootEdit";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { orderedIndex } from "./orderedIndex";
import { reviseCollection } from "./reviseCollection";

/**
 * Collect each index's replacements before copying its affected pages.
 * A change of membership rebuilds only the indexes whose order can change.
 */
export function indexEditedForest(
  previous: IForest,
  edits: readonly IRootEdit[],
  deltaBytes: number,
  stamp: number,
  admissions: IForest["admissions"] = previous.admissions,
): IForest {
  const changed: IRoot[] = [];
  const roots = new Map<string, IRoot | undefined>();
  const collections = new Map<string, ICollection | undefined>();
  const rootGroups: Map<
    string,
    { readonly members: Map<string, IMember | undefined>; preserveIds: boolean }
  > = new Map();
  const childGroups: Map<string, Map<string, IMember>> = new Map();

  function editRootGroup(
    key: string,
    preservesIds: boolean,
  ): Map<string, IMember | undefined> {
    let group = rootGroups.get(key);
    if (group === undefined) {
      group = {
        members: new Map(),
        preserveIds: preservesIds,
      };
      rootGroups.set(key, group);
    } else if (!preservesIds) {
      group.preserveIds = false;
    }
    return group.members;
  }

  for (let i: number = 0; i < edits.length; ++i) {
    const { key: name, before, after }: IRootEdit = edits[i]!;
    roots.set(name, after);
    if (before !== undefined) {
      changed.push(before);
      for (const child of before.children)
        collections.set(collectionKey(child.type, child.scope), undefined);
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
      editRootGroup(key, false).set(before.node.id, undefined);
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

  for (const [key, { members: updates, preserveIds }] of rootGroups) {
    const prior: ICollection | undefined = previous.collections.get(key);
    const members = orderedIndex<IMember>(prior?.members ?? new Map(), updates);
    if (members.size === 0) {
      collections.set(key, undefined);
    } else if (preserveIds) {
      collections.set(
        key,
        prior?.ids !== undefined ? { members, ids: prior.ids } : { members },
      );
    } else {
      collections.set(
        key,
        reviseCollection(prior, members),
      );
    }
  }
  for (const [key, members] of childGroups)
    collections.set(
      key,
      reviseCollection(previous.collections.get(key), orderedIndex(members)),
    );

  return {
    kinds: previous.kinds,
    ...(previous.brands && { brands: previous.brands }),
    stamp,
    changedAt: advanceDurability(previous.changedAt, changed, stamp, previous.kinds),
    revision: previous.revision + 1,
    roots: orderedIndex(previous.roots, roots),
    collections: orderedIndex(previous.collections, collections),
    bytes: previous.bytes + deltaBytes,
    admissions,
    overlays: new Map(),
    used: 0,
  };
}
