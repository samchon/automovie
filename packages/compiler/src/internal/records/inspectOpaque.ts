import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_TAG: (() => string | undefined) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, Symbol.toStringTag)?.get;
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const TYPED_ARRAY_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "length")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;

/**
 * Walk an opaque answer once to reject any escaped query handle and account for
 * its reachable byte size (buffers, strings, collections and object slots) so
 * session and shared-store capacities bound opaque records honestly.
 *
 * Report each owner with its known size, or without a size if it can be a
 * backing buffer. A reference costs eight bytes and a string two per code unit.
 * @reference [ECMA-262](https://tc39.es/ecma262/multipage/structured-data.html#sec-arraybuffer.isview): views reference a backing buffer.
 */
export function inspectOpaque(
  store: Pick<IStore, "handles" | "kept">,
  root: unknown,
  retain: (item: object, bytes?: number) => void,
): number {
  const seen: Set<object> = new Set();
  const stack: unknown[] = [root];
  let bytes: number = 0;
  while (stack.length > 0) {
    const item: unknown = stack.pop();
    bytes += 8;
    if (typeof item === "string") {
      bytes += 2 * item.length;
      continue;
    }
    if (typeof item === "bigint") {
      bytes += 2 * String(item).length;
      continue;
    }
    if (item === null || (typeof item !== "object" && typeof item !== "function"))
      continue;
    const obj: object = item as object;
    if (store.handles.has(obj))
      throw new Error("A query handle escaped its request");
    if (seen.has(obj)) continue;
    seen.add(obj);
    const kept: IKept | undefined = store.kept.get(obj);
    if (kept !== undefined) {
      for (const [owner, size] of kept.owners) retain(owner, size);
      continue;
    }
    // Arrays, functions and views cannot be buffers. An object with a plain
    // prototype can still be a buffer whose prototype was replaced.
    const view: ArrayBufferView | null = ArrayBuffer.isView(item) ? item : null;
    const array: boolean = Array.isArray(obj);
    if (view === null && !array && typeof item !== "function") retain(obj);
    if (item instanceof Map) {
      for (const [k, v] of item) {
        stack.push(k);
        stack.push(v);
      }
    } else if (item instanceof Set) {
      for (const v of item) stack.push(v);
    }
    if (view !== null) {
      const dataViewBuffer: ArrayBufferLike | null = readDataViewBuffer(view);
      if (dataViewBuffer !== null) {
        stack.push(dataViewBuffer);
      } else {
        const backing: ArrayBufferLike =
          TYPED_ARRAY_BUFFER !== undefined ? TYPED_ARRAY_BUFFER.call(view) : view.buffer;
        stack.push(backing);
        const length: number =
          TYPED_ARRAY_LENGTH !== undefined
            ? TYPED_ARRAY_LENGTH.call(view)
            : (view as { readonly length?: number }).length ?? 0;
        for (const sym of Object.getOwnPropertySymbols(obj)) {
          const desc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(obj, sym);
          if (desc) pushDescriptor(stack, desc);
        }
        for (const name of Object.getOwnPropertyNames(obj)) {
          const idx: number = Number(name);
          if (Number.isInteger(idx) && idx >= 0 && idx < length && String(idx) === name)
            continue;
          const desc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(obj, name);
          if (desc) pushDescriptor(stack, desc);
        }
        continue;
      }
    }
    for (const key of Reflect.ownKeys(obj)) {
      if (array && key === "length") continue;
      const desc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(obj, key);
      if (desc) pushDescriptor(stack, desc);
    }
  }
  return bytes;
}

/** Read intrinsic backing buffer of a DataView across realms, or null if `item` is a TypedArray. */
function readDataViewBuffer(item: ArrayBufferView): ArrayBufferLike | null {
  // The intrinsic tag reads the internal slot even on a detached array.
  if (TYPED_ARRAY_TAG?.call(item) !== undefined) return null;
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      return DATA_VIEW_BUFFER.call(item);
    } catch {
      return null;
    }
  }
  return item instanceof DataView ? item.buffer : null;
}

function pushDescriptor(stack: unknown[], desc: PropertyDescriptor): void {
  if ("value" in desc) stack.push(desc.value);
  if (desc.get !== undefined) stack.push(desc.get);
  if (desc.set !== undefined) stack.push(desc.set);
}
