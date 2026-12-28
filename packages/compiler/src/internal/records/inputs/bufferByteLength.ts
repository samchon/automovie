const LENGTH: () => number = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
const SHARED: (() => number) | undefined = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get;

/** Read the storage size across realms and replaced prototypes, including a zero-length buffer. */
export function bufferByteLength(item: object): number | null {
  return ordinaryByteLength(item) ?? sharedByteLength(item);
}

/** A shared buffer is not a valid standalone declaration buffer. */
export function ordinaryByteLength(item: object): number | null {
  try {
    return LENGTH.call(item);
  } catch {
    return null;
  }
}

/** Shared storage may back a view or belong to an opaque answer. */
export function sharedByteLength(item: object): number | null {
  if (!SHARED) return null;
  try {
    return SHARED.call(item);
  } catch {
    return null;
  }
}
