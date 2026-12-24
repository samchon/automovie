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
  }
  record.owners[part] = owners;
  for (const [owner, bytes] of owners) {
    const held = store.charges.get(owner);
    if (held) ++held.references;
    else {
      store.charges.set(owner, { bytes, references: 1 });
      store.bytes += bytes;
    }
  }
  store.peak = Math.max(store.peak, store.bytes);
}
