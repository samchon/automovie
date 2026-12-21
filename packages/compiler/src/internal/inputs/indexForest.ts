import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { durability } from "./durability";

// Salsa 72657530fc98 src/runtime.rs:223–246. Write the least durable clocks
// through the modified collection's clock, once for the whole edit.
export function indexForest(
  previous: IForest,
  roots: ReadonlyMap<string, IRoot>,
  revision: number = previous.revision + 1,
): IForest {
  const groups: Map<string, Map<string, IMember>> = new Map();
  const collections: Map<string, ICollection> = new Map();
  const modified: number[] = [...previous.modified];
  let bytes: number = 0;
  function changed(type: IAutoMovieDeclaration["type"]): void {
    const level = durability(type);
    if (modified[level] !== revision) modified.fill(revision, 0, level + 1);
  }
  function append(member: IMember): void {
    const key: string = collectionKey(member.type, member.scope);
    let group: Map<string, IMember> | undefined = groups.get(key);
    if (group === undefined) groups.set(key, (group = new Map()));
    group.set(member.id, member);
    if (member.revised === revision) changed(member.type);
  }
  for (const root of roots.values()) {
    bytes += root.bytes;
    append(root.node);
    const children = root.children;
    for (let i = 0; i < children.length; ++i) append(children[i]!);
  }
  for (const [key, members] of groups) {
    const old: ICollection | undefined = previous.collections.get(key);
    const order: MapIterator<string> | undefined = old?.members.keys();
    let same: boolean = old?.members.size === members.size;
    if (same) for (const id of members.keys())
      if (order?.next().value !== id) {
        same = false;
        break;
      }
    if (!same) changed(members.values().next().value!.type);
    collections.set(key, { members, revision: same ? old!.revision : revision });
  }
  for (const [key, old] of previous.collections)
    if (!groups.has(key)) changed(old.members.values().next().value!.type);
  return { revision, roots, collections, modified, bytes };
}
