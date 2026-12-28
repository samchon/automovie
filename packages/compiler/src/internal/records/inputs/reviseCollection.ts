import type { ICollection } from "./ICollection";
import type { IMember } from "./IMember";

/**
 * Make the collection that stands after an edit. The same members in the same order leave the one
 * before, and the same ids in the same order leave what was made of them.
 */
export function reviseCollection(
  previous: ICollection | undefined,
  members: ReadonlyMap<string, IMember>,
): ICollection {
  if (previous === undefined || previous.members.size !== members.size)
    return { members };
  let isSame: boolean = true;
  const before: MapIterator<[string, IMember]> = previous.members.entries();
  for (const [id, member] of members) {
    const [priorId, prior]: [string, IMember] = before.next().value!;
    if (priorId !== id) return { members };
    if (prior !== member) isSame = false;
  }
  if (isSame) return previous;
  return previous.ids === undefined
    ? { members }
    : { members, ids: previous.ids };
}
