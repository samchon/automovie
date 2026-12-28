import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";
import { isMap } from "./isMap";
import { isSet } from "./isSet";

type Kind = "map" | "set" | "buffer" | "shared" | null;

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
): Kind {
  if (isMap(item, brands)) return "map";
  if (isSet(item, brands)) return "set";
  if (brands) {
    if (!brands.isAnyArrayBuffer(item)) return null;
    if (!distinguishShared) return "buffer";
    if (brands.isSharedArrayBuffer?.(item)) return "shared";
    if (brands.isArrayBuffer?.(item)) {
      bufferByteLength(item, "ordinary");
      return "buffer";
    }
  }
  if (bufferByteLength(item, "ordinary") !== null) return "buffer";
  if (bufferByteLength(item, "shared") === null) return null;
  return distinguishShared ? "shared" : "buffer";
}
