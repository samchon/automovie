import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { chargeMetadata } from "./chargeMetadata";
import { sampleWorking } from "./sampleWorking";

/**
 * Make the named parts of a kept answer known to other values, once it is used in one of them.
 *
 * Its own encoding told them, so nothing is encoded here. The answer holds one reference to each of
 * them until it is released.
 */
export function indexParts(store: IStore, kept: IKept): void {
  if (kept.parts !== undefined || kept.bytes === undefined) return;
  const { bytes, named } = kept;
  const trial = store.activeTrial;
  const recorded: Set<object> = new Set();
  kept.parts = recorded;
  // Reused bytes omit the children from this encoding. Follow their original
  // links once per answer, stopping at each digest or already recorded child.
  const pending: IIndexedPart[] = [];
  function refer(part: IIndexedPart): void {
    pending.push(part);
    while (pending.length) {
      const next: IIndexedPart = pending.pop()!;
      ++next.references;
      for (const child of next.inner) {
        trial?.debit("dependencies");
        if (recorded.has(child)) continue;
        const known = store.partDigests.get(child);
        if (known === undefined) continue;
        recorded.add(child);
        pending.push(known);
      }
    }
  }
  for (const [i, { item, digest, start, end, first }] of named.entries()) {
    trial?.debit("dependencies");
    if (recorded.has(item) || store.kept.has(item)) continue;
    const part: IIndexedPart | undefined = store.partDigests.get(item);
    recorded.add(item);
    if (part !== undefined) {
      refer(part);
      continue;
    }
    // Children precede their parent. Skip the whole span of each indexed
    // child instead of copying its descendants into every ancestor.
    const inner: object[] = [];
    for (let j = i - 1; j >= first;) {
      trial?.debit("dependencies");
      const child = named[j]!;
      if (recorded.has(child.item)) {
        inner.push(child.item);
        j = child.first - 1;
      } else --j;
    }
    const indexed: IIndexedPart = {
      digest,
      bytes: digest === null ? bytes.subarray(start, end) : undefined,
      inner,
      references: 1,
    };
    store.partDigests.set(item, indexed);
    if (indexed.bytes) chargeMetadata(store, indexed.bytes.buffer, indexed.bytes.buffer.byteLength);
    chargeMetadata(store, indexed, 8 * (6 + inner.length) + 2 * (digest?.length ?? 0));
  }
  const slots: number = recorded.size * 8;
  kept.metadataBytes = (kept.metadataBytes ?? 0) + slots;
  store.bytes += slots;
  store.peak = Math.max(store.peak, store.bytes);
  if (store.activeTrial) sampleWorking(store);
}
