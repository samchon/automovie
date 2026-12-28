import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { reviseCollection } from "./reviseCollection";

/** Make the forest that stands after an accepted edit. */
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
  const priorKeys: readonly string[] = [...previous.roots.keys()];
  let index: number = 0;
  for (const [key, root] of roots) {
    const before: IRoot | undefined = previous.roots.get(key);
    if (before !== root || priorKeys[index] !== key) {
      changed.push(root);
      if (before !== undefined) changed.push(before);
    }
    ++index;
    bytes += root.bytes;
    append(root.node);
    for (const child of root.children) append(child);
  }
  for (const [key, before] of previous.roots)
    if (!roots.has(key)) changed.push(before);
  const collections: Map<string, ICollection> = new Map();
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
