import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { admissionBytes } from "./admissionBytes";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import type { measureEdit } from "./measureEdit";
import { orderedIndex } from "./orderedIndex";
import { reviseCollection } from "./reviseCollection";

/** Make the forest that stands after an accepted full replacement. */
export function indexForest(
  previous: IForest,
  roots: ReadonlyMap<string, IRoot>,
  stamp: number,
  admissions: IForest["admissions"] = previous.admissions,
  meter?: ReturnType<typeof measureEdit>,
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
    const items = admissions.size ? admissions.get(key) : undefined;
    bytes += items ? root.bytes + admissionBytes(items, meter) : root.bytes;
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
      reviseCollection(previous.collections.get(key), orderedIndex(members)),
    );
  return {
    kinds: previous.kinds,
    ...(previous.brands && { brands: previous.brands }),
    stamp,
    changedAt: advanceDurability(previous.changedAt, changed, stamp, previous.kinds),
    revision: previous.revision + 1,
    roots: orderedIndex(roots),
    collections: orderedIndex(collections),
    bytes,
    admissions,
    overlays: new Map(),
    used: 0,
  };
}
