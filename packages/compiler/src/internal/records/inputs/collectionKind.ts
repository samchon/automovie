import type { IBrands } from "./IBrands";

const MAP_SIZE = Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!;
const SET_SIZE = Object.getOwnPropertyDescriptor(Set.prototype, "size")!.get!;
const LENGTH = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
const SHARED = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;

/**
 * Read internal collection and buffer slots without host built-ins, even when a value has
 * no prototype or a shadowed field of its own. Uses caller-injected brand checks when
 * supplied so plain records need not throw intrinsic getters.
 */
export function collectionKind(
  item: object,
  brands?: IBrands,
): "map" | "set" | "buffer" | null {
  if (brands !== undefined) {
    if (brands.isMap(item)) return "map";
    if (brands.isSet(item)) return "set";
    return brands.isAnyArrayBuffer(item) ? "buffer" : null;
  }
  if (accepts(MAP_SIZE, item)) return "map";
  if (accepts(SET_SIZE, item)) return "set";
  if (accepts(LENGTH, item) || (SHARED &&
    accepts(SHARED, item)))
    return "buffer";
  return null;
}

function accepts(getter: () => unknown, item: object): boolean {
  try {
    getter.call(item);
    return true;
  } catch {
    return false;
  }
}
