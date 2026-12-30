import type { ICharge } from "./ICharge";
import type { IStore } from "./IStore";
import { releaseKept } from "./releaseKept";

/**
 * Acquire the new roots before dropping the old ones. A new answer may
 * contain the last live reference to the old answer or one of its children.
 * Only a root's first and last references change its children's counts.
 */
export function replaceOwners(
  store: IStore,
  before: ReadonlyMap<object, number>,
  after: ReadonlyMap<object, number>,
): void {
  function acquire(owner: object, bytes: number): ICharge {
    const held = store.charges.get(owner);
    if (held) {
      if (held.references === 1 && before.has(owner) && held.bytes !== bytes) {
        // A private key or edge table can change size in place.
        store.bytes += bytes - held.bytes;
        const updated: ICharge = { ...held, bytes, references: 2 };
        store.charges.set(owner, updated);
        return updated;
      }
      ++held.references;
      return held;
    }
    const added: ICharge = { bytes, references: 1 };
    store.charges.set(owner, added);
    store.bytes += bytes;
    return added;
  }
  for (const [owner, bytes] of after) {
    const held: ICharge = acquire(owner, bytes);
    if (held.children) continue;
    const children = store.kept.get(owner)?.owners ?? store.opaqueKept.get(owner);
    if (!children || children.size === 1) continue;
    // A child root was admitted before its parent, so its own links
    // already exist. The key and size of each link occupy two slots.
    held.children = children;
    store.bytes += (children.size - 1) * 16;
    for (const [child, size] of children)
      if (child !== owner) acquire(child, size);
  }
  store.peak = Math.max(store.peak, store.bytes);
  let pending: object[] | undefined;
  function release(owner: object): void {
    const held = store.charges.get(owner)!;
    if (--held.references > 0) return;
    store.bytes -= held.bytes;
    store.charges.delete(owner);
    store.opaqueKept.delete(owner);
    if (held.children) {
      store.bytes -= (held.children.size - 1) * 16;
      pending ??= [];
      for (const child of held.children.keys())
        if (child !== owner) pending.push(child);
    }
    releaseKept(store, owner);
  }
  for (const owner of before.keys()) release(owner);
  while (pending?.length) release(pending.pop()!);
}
