import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";

/** Immutable ECMA-262 internal-slot classification for collection and binary buffer objects. */
export type SlotKind = "none" | "map" | "set" | "buffer" | "shared";

const MAP_SIZE: () => number = Object.getOwnPropertyDescriptor(
  Map.prototype,
  "size",
)!.get!;
const SET_SIZE: () => number = Object.getOwnPropertyDescriptor(
  Set.prototype,
  "size",
)!.get!;

/**
 * Per-object immutable internal-slot cache used only when no host `brands` are injected.
 *
 * By ECMA-262, internal slots (`[[MapData]]`, `[[SetData]]`, `[[ArrayBufferData]]`, and
 * whether an array buffer is shared) are fixed at object creation and cannot be added or
 * removed by prototype mutation, property assignment, or cross-realm transfer. Caching the
 * result eliminates repeated throwing probes on revisited objects across edits and nested
 * opaque records while preserving exact cross-realm and masked-prototype semantics.
 */
const KNOWN_SLOTS: WeakMap<object, SlotKind> = new WeakMap();

/**
 * Identify whether `item` holds a `Map`, `Set`, `ArrayBuffer`, or `SharedArrayBuffer`
 * internal slot across realms and masked prototypes, without invoking user getters or
 * `Symbol.toStringTag`.
 */
export function slotKind(item: object, brands?: IBrands): SlotKind {
  if (brands !== undefined) {
    if (brands.isMap(item)) return "map";
    if (brands.isSet(item)) return "set";
    if (!brands.isAnyArrayBuffer(item)) return "none";
    if (brands.isSharedArrayBuffer?.(item)) return "shared";
    if (brands.isArrayBuffer?.(item)) return "buffer";
    return bufferByteLength(item, "ordinary") !== null ? "buffer" : "shared";
  }

  const cached: SlotKind | undefined = KNOWN_SLOTS.get(item);
  if (cached !== undefined) return cached;

  const detected: SlotKind = detectSlotKind(item);
  KNOWN_SLOTS.set(item, detected);
  return detected;
}

function detectSlotKind(item: object): SlotKind {
  // Fast non-throwing same-realm hints: probe the hinted slot first so genuine same-realm
  // collections and buffers incur zero thrown TypeErrors even on their first visit.
  if (item instanceof Map && hasMapSlot(item)) return "map";
  if (item instanceof Set && hasSetSlot(item)) return "set";
  if (item instanceof ArrayBuffer && bufferByteLength(item, "ordinary") !== null) return "buffer";
  if (
    typeof SharedArrayBuffer !== "undefined" &&
    item instanceof SharedArrayBuffer &&
    bufferByteLength(item, "shared") !== null
  )
    return "shared";

  // General fallback for plain objects, masked prototypes (`Object.setPrototypeOf`), and
  // cross-realm collections/buffers. Cached in `KNOWN_SLOTS` so each object pays at most once.
  if (hasMapSlot(item)) return "map";
  if (hasSetSlot(item)) return "set";
  if (bufferByteLength(item, "ordinary") !== null) return "buffer";
  if (bufferByteLength(item, "shared") !== null) return "shared";
  return "none";
}

function hasMapSlot(item: object): boolean {
  try {
    MAP_SIZE.call(item);
    return true;
  } catch {
    return false;
  }
}

function hasSetSlot(item: object): boolean {
  try {
    SET_SIZE.call(item);
    return true;
  } catch {
    return false;
  }
}
