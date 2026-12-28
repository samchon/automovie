const LENGTH: () => number = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
const SHARED: (() => number) | undefined = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get;

/** Read the storage size across realms and replaced prototypes, including a zero-length buffer. */
export function bufferByteLength(item: object): number | null {
  try {
    return LENGTH.call(item);
  } catch {
    if (!SHARED) return null;
  }
  try {
    return SHARED.call(item);
  } catch {
    return null;
  }
}
