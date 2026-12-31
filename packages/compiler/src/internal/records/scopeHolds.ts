import type { IReadScope } from "./IReadScope";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";

/**
 * Whether every transitive member, collection, and child record in `scope` still
 * matches its exact identity, version, and serial in `forest`.
 * A reverse member index requires a present member for every lookup.
 */
export function scopeHolds(
  store: IStore,
  scope: IReadScope,
  forest: IForest,
  requireMembers: boolean = false,
): boolean {
  const { identities }: IStore = store;
  const trial = store.activeTrial;
  const { members, collections, children }: IReadScope = scope;
  for (let i: number = 0; i < children.length; ++i) {
    trial?.debit("dependencies");
    const [child, version, serial, trace] = children[i]!;
    if (
      (child.observesTrace && forest.admissions.size > 0) ||
      child.released ||
      child.busy ||
      child.version !== version ||
      child.serial !== serial ||
      child.trace !== trace
    )
      return false;
  }
  for (let i: number = 0; i < members.length; ++i) {
    trial?.debit("dependencies");
    const [collection, id, expected] = members[i]!;
    if (requireMembers && expected === 0) return false;
    const current: object | undefined = forest.collections
      .get(collection)
      ?.members.get(id);
    const actual: number | undefined =
      current === undefined ? 0 : identities.get(current);
    if (actual !== expected) return false;
  }
  for (let i: number = 0; i < collections.length; ++i) {
    trial?.debit("dependencies");
    const [collection, expected] = collections[i]!;
    const current: object | undefined = forest.collections.get(collection);
    const actual: number | undefined =
      current === undefined ? 0 : identities.get(current);
    if (actual !== expected) return false;
  }
  return true;
}
