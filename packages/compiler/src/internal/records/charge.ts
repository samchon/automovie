import type { IKept } from "./IKept";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";

/** Replace what one part of a record holds. An object that several records hold counts once. */
export function charge(
  store: IStore,
  record: IRecord,
  part: keyof IRecord["owners"],
  owners: ReadonlyMap<object, number>,
): void {
  for (const owner of record.owners[part].keys()) {
    const held = store.charges.get(owner)!;
    if (--held.references > 0) continue;
    store.bytes -= held.bytes;
    store.charges.delete(owner);
    // A replacement that still owns this object keeps its metadata alive.
    if (owners.has(owner)) continue;
    store.opaqueKept.delete(owner);
    const kept: IKept | undefined = store.kept.get(owner);
    if (kept === undefined) continue;
    store.kept.delete(owner);
    if (kept.parts !== undefined) {
      for (const child of kept.parts) {
        const entry = store.partDigests.get(child);
        if (entry === undefined) continue;
        if (--entry.references <= 0) store.partDigests.delete(child);
      }
    }
  }
  for (const [owner, bytes] of owners) {
    const held = store.charges.get(owner);
    if (held) ++held.references;
    else {
      store.charges.set(owner, { bytes, references: 1 });
      store.bytes += bytes;
    }
  }
  record.owners[part] = owners;
  store.peak = Math.max(store.peak, store.bytes);
}
