import type { IBrands } from "./IBrands";
import { ordinaryByteLength, sharedByteLength } from "./bufferByteLength";
import { isMap } from "./isMap";
import { isSet } from "./isSet";

/**
 * Read internal collection and buffer slots without host built-ins, even when a value has
 * no prototype or a shadowed field of its own. Uses caller-injected brand checks when
 * supplied so plain records need not throw intrinsic getters.
 *
 * @param distinguishShared A declaration may copy an ordinary buffer but must refuse shared storage.
 */
export function collectionKind(
  item: object,
  brands?: IBrands,
  distinguishShared = false,
): "map" | "set" | "buffer" | "shared" | null {
  if (isMap(item, brands)) return "map";
  if (isSet(item, brands)) return "set";
  if (brands) {
    if (!brands.isAnyArrayBuffer(item)) return null;
    if (!distinguishShared) return "buffer";
  }
  if (ordinaryByteLength(item) !== null) return "buffer";
  if (sharedByteLength(item) === null) return null;
  return distinguishShared ? "shared" : "buffer";
}
