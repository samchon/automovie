import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";
import { isMap } from "./isMap";
import { isSet } from "./isSet";

type Result =
  | { readonly kind: "none" | "map" | "set" }
  | { readonly kind: "buffer" | "shared"; readonly length: number };

/**
 * Identify whether `item` holds a `Map`, `Set`, `ArrayBuffer`, or `SharedArrayBuffer`
 * internal slot across realms and masked prototypes, optionally measuring buffer length
 * in the same pass so callers never probe intrinsic getters twice.
 *
 * Uses caller-injected non-throwing host brand checks when supplied.
 */
export function slotKind(
  item: object,
  brands?: IBrands,
  plainVerified: boolean = false,
  measureShared: boolean = true,
): Result {
  if (brands !== undefined) {
    if (brands.isMap(item)) return { kind: "map" };
    if (plainVerified) return { kind: "none" };
    if (brands.isSet(item)) return { kind: "set" };
    if (!brands.isAnyArrayBuffer(item)) return { kind: "none" };
    if (brands.isSharedArrayBuffer?.(item)) {
      if (!measureShared) return { kind: "shared", length: 0 };
      const length: number | null = bufferByteLength(item, "shared");
      return length !== null ? { kind: "shared", length } : { kind: "none" };
    }
    if (brands.isArrayBuffer?.(item)) {
      const length: number | null = bufferByteLength(item, "ordinary");
      return length !== null ? { kind: "buffer", length } : { kind: "none" };
    }
    const ordinary: number | null = bufferByteLength(item, "ordinary");
    if (ordinary !== null) return { kind: "buffer", length: ordinary };
    const shared: number | null = bufferByteLength(item, "shared");
    return shared !== null ? { kind: "shared", length: shared } : { kind: "none" };
  }

  if (isMap(item)) return { kind: "map" };
  // Plain values previously verified by `measureValue` contain only plain records, arrays
  // or Maps—never Sets, ArrayBuffers or SharedArrayBuffers—so skip the remaining 3 probes.
  if (plainVerified) return { kind: "none" };
  if (isSet(item)) return { kind: "set" };
  const ordinary: number | null = bufferByteLength(item, "ordinary");
  if (ordinary !== null) return { kind: "buffer", length: ordinary };
  const shared: number | null = bufferByteLength(item, "shared");
  if (shared !== null) return { kind: "shared", length: shared };
  return { kind: "none" };
}
