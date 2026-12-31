import type { ICharge } from "./ICharge";
import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { releaseKept } from "./releaseKept";
import { sampleWorking } from "./sampleWorking";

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
  const trial = store.activeTrial;
  trial?.debit("operations", before.size + after.size);
  function acquire(owner: object, bytes: number): ICharge {
    const held = store.charges.get(owner);
    if (held) {
      if (held.references === 1 && before.has(owner) && held.bytes !== bytes) {
        // A private key or edge table can change size in place.
        store.bytes += bytes - held.bytes;
        if (store.trialShared && store.shared) {
          const shared = store.shared[SHARED_STORE].sizeOf(owner);
          store.trialShared.bytes += Math.min(shared, bytes) - Math.min(shared, held.bytes);
        }
        const updated: ICharge = { ...held, bytes, references: 2 };
        store.charges.set(owner, updated);
        return updated;
      }
      ++held.references;
      return held;
    }
    const added: ICharge = { bytes, references: 1 };
    const copies = store.trialCopies;
    const release = copies?.buffers.get(owner);
    if (copies && release) {
      copies.buffers.delete(owner);
      copies.pending.delete(release);
      release();
    }
    store.charges.set(owner, added);
    if (store.trialShared && store.shared)
      store.trialShared.bytes += Math.min(bytes, store.shared[SHARED_STORE].sizeOf(owner));
    store.bytes += bytes;
    return added;
  }
  function attach(owner: object, held: ICharge, children: ReadonlyMap<object, number>): void {
    // A direct table already occupies two slots per additional link.
    if (!held.direct) store.bytes += (children.size - 1) * 16;
    delete held.direct;
    held.children = children;
    trial?.debit("operations", children.size);
    for (const [child, size] of children) {
      if (child === owner) continue;
      const nested = acquire(child, size);
      // A wrapper previously held only by direct records can now outlive
      // them. Its descendants were already admitted when it was charged.
      if (nested.direct) attach(child, nested, nested.direct);
    }
  }
  for (const [owner, bytes] of after) {
    const held: ICharge = acquire(owner, bytes);
    if (held.children || held.direct === after) continue;
    const children = held.direct ?? store.kept.get(owner)?.owners ?? store.opaqueKept.get(owner);
    if (!children) continue;
    // A forwarded answer already charges every entry in its own table.
    if (children === after) {
      store.bytes += (children.size - 1) * 16;
      held.direct = children;
    } else attach(owner, held, children);
  }
  store.peak = Math.max(store.peak, store.bytes);
  if (store.activeTrial) sampleWorking(store);
  let pending: object[] | undefined;
  function release(owner: object): void {
    const held = store.charges.get(owner)!;
    if (--held.references > 0) return;
    if (held.workspace) store.trialWorkspace = (store.trialWorkspace ?? 0) - held.workspace;
    store.bytes -= held.bytes;
    if (store.trialShared && store.shared)
      store.trialShared.bytes -= Math.min(held.bytes, store.shared[SHARED_STORE].sizeOf(owner));
    store.charges.delete(owner);
    store.opaqueKept.delete(owner);
    if (held.direct) store.bytes -= (held.direct.size - 1) * 16;
    if (held.children && held.children.size > 1) {
      trial?.debit("operations", held.children.size);
      store.bytes -= (held.children.size - 1) * 16;
      pending ??= [];
      for (const child of held.children.keys())
        if (child !== owner) pending.push(child);
    }
    releaseKept(store, owner);
  }
  for (const owner of before.keys()) release(owner);
  while (pending?.length) {
    trial?.debit("dependencies");
    release(pending.pop()!);
  }
  if (trial && before.size) sampleWorking(store);
}
