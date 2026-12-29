import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";
import { isMap } from "./isMap";
import { isSet } from "./isSet";

/** Internal-slot classification for collection and binary buffer objects. */
export type SlotKind = "none" | "map" | "set" | "buffer" | "shared";

/**
 * Identify whether `item` holds a `Map`, `Set`, `ArrayBuffer`, or `SharedArrayBuffer`
 * internal slot across realms and masked prototypes, without invoking `instanceof`,
 * `Object.getPrototypeOf`, user getters, or `Symbol.toStringTag`.
 *
 * Uses caller-injected non-throwing host brand checks when supplied.
 */
export function slotKind(
  item: object,
  brands?: IBrands,
  plainVerified: boolean = false,
): SlotKind {
  if (brands !== undefined) {
    if (brands.isMap(item)) return "map";
    if (plainVerified) return "none";
    if (brands.isSet(item)) return "set";
    if (!brands.isAnyArrayBuffer(item)) return "none";
    if (brands.isSharedArrayBuffer?.(item)) return "shared";
    if (brands.isArrayBuffer?.(item)) return "buffer";
    return bufferByteLength(item, "ordinary") !== null ? "buffer" : "shared";
  }

  if (isMap(item)) return "map";
  // Plain values previously verified by `measureValue` contain only plain records, arrays
  // or Maps—never Sets, ArrayBuffers or SharedArrayBuffers—so skip the remaining 3 probes.
  if (plainVerified) return "none";
  if (isSet(item)) return "set";
  if (bufferByteLength(item, "ordinary") !== null) return "buffer";
  if (bufferByteLength(item, "shared") !== null) return "shared";
  return "none";
}
