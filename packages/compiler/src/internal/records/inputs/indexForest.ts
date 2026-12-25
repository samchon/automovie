import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";

/** Make the forest that stands after an accepted edit. */
export function indexForest(
  previous: IForest,
  roots: ReadonlyMap<string, IRoot>,
  stamp: number,
): IForest {
  const groups: Map<string, Map<string, IMember>> = new Map();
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
  for (const root of roots.values()) {
    bytes += root.bytes;
    append(root.node);
    for (const child of root.children) append(child);
  }
  const collections: Map<string, ICollection> = new Map();
  for (const [key, members] of groups) collections.set(key, { members });
  return {
    kinds: previous.kinds,
    stamp,
    revision: previous.revision + 1,
    roots,
    collections,
    bytes,
    overlays: new Map(),
    used: 0,
  };
}
