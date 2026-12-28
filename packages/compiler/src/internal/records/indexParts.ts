import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

/**
 * Make the named parts of a kept answer known to other values, once it is used in one of them.
 *
 * Its own encoding told them, so nothing is encoded here. The answer holds one reference to each of
 * them until it is released.
 */
export function indexParts(store: IStore, kept: IKept): void {
  if (kept.parts !== undefined || kept.bytes === undefined) return;
  const { bytes, named } = kept;
  const recorded: Set<object> = new Set();
  kept.parts = recorded;
  const refer = (item: object, part: IIndexedPart): void => {
    if (recorded.has(item)) return;
    recorded.add(item);
    ++part.references;
  };
  for (const [i, { item, digest, start, end, first }] of named.entries()) {
    if (store.kept.has(item)) continue;
    let part: IIndexedPart | undefined = store.partDigests.get(item);
    if (part === undefined) {
      part = {
        digest,
        bytes: digest === null ? bytes.subarray(start, end) : undefined,
        inner: named.slice(first, i).map((one) => one.item),
        references: 0,
      };
      store.partDigests.set(item, part);
    }
    refer(item, part);
    // Its bytes were taken as they stand, so this encoding did not tell what lies in it.
    for (const one of part.inner) {
      const known: IIndexedPart | undefined = store.partDigests.get(one);
      if (known !== undefined) refer(one, known);
    }
  }
}
