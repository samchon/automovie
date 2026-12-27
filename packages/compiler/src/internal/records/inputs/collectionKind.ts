interface IBrands {
  isMap(item: object): boolean;
  isSet(item: object): boolean;
  isAnyArrayBuffer(item: object): boolean;
}

interface IHost {
  process?: {
    getBuiltinModule?(id: "node:util"): { types: IBrands } | undefined;
  };
}

const TYPES = (globalThis as IHost).process?.getBuiltinModule?.(
  "node:util",
)?.types;
const MAP_SIZE = Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!;
const SET_SIZE = Object.getOwnPropertyDescriptor(Set.prototype, "size")!.get!;
const LENGTH = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
const SHARED = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;

/** Read internal slots even when a collection has no prototype or a field of its own. */
export function collectionKind(item: object): "map" | "set" | "buffer" | null {
  if (TYPES) {
    if (TYPES.isMap(item)) return "map";
    if (TYPES.isSet(item)) return "set";
    return TYPES.isAnyArrayBuffer(item) ? "buffer" : null;
  }
  // Browsers have no host brand tests. Use the intrinsic getters, never a
  // user-supplied iterator, byte length or Symbol.toStringTag.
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
