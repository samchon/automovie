const LENGTH: () => number = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
const SHARED: (() => number) | undefined = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get;

/** Read the storage size across realms and replaced prototypes, including a zero-length buffer. */
export function bufferByteLength(item: object, kind?: "ordinary" | "shared"): number | null {
  if (kind === "ordinary") return ordinaryByteLength(item);
  if (kind === "shared") return sharedByteLength(item);
  return ordinaryByteLength(item) ?? sharedByteLength(item);
}

/** A shared buffer is not a valid standalone declaration buffer. */
function ordinaryByteLength(item: object): number | null {
  try {
    return LENGTH.call(item);
  } catch {
    return null;
  }
}

/** Shared storage may back a view or belong to an opaque answer. */
function sharedByteLength(item: object): number | null {
  if (!SHARED) return null;
  try {
    return SHARED.call(item);
  } catch {
    return null;
  }
}
