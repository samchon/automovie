import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { chargeMetadata } from "./chargeMetadata";

/** Release only materialized metadata. A slice can outlive its original answer. */
export function releaseKept(store: IStore, owner: object, installed?: IKept): void {
  // A failed encoder lookup cannot also be the prerequisite for rollback.
  const kept: IKept | undefined = installed ?? store.kept.get(owner);
  if (!kept) return;
  store.kept.delete(owner);
  if (kept.encoding) chargeMetadata(store, kept.encoding);
  if (kept.pendingContent) {
    chargeMetadata(store, kept.pendingContent.buffer);
    delete kept.pendingContent;
  }
  store.bytes -= kept.metadataBytes ?? 0;
  if (!kept.parts) return;
  for (const child of kept.parts) {
    store.activeTrial?.debit("dependencies");
    const entry: IIndexedPart | undefined = store.partDigests.get(child);
    if (!entry || --entry.references > 0) continue;
    store.partDigests.delete(child);
    if (entry.bytes) chargeMetadata(store, entry.bytes.buffer);
    chargeMetadata(store, entry);
  }
}
