import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";
import { isMap } from "./isMap";
import { isSet } from "./isSet";

/**
 * Read internal collection and buffer slots without host built-ins, even when a value has
 * no prototype or a shadowed field of its own. Uses caller-injected brand checks when
 * supplied so plain records need not throw intrinsic getters.
 */
export function collectionKind(
  item: object,
  brands?: IBrands,
): "map" | "set" | "buffer" | null {
  if (isMap(item, brands)) return "map";
  if (isSet(item, brands)) return "set";
  if (brands !== undefined) return brands.isAnyArrayBuffer(item) ? "buffer" : null;
  return bufferByteLength(item) === null ? null : "buffer";
}
