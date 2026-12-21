import type { IEncoding } from "./IEncoding";
import { compareKeys } from "./compareKeys";

// LLVM 7d9aa87dfaff llvm/include/llvm/Support/HashBuilder.h:146–201 and
// llvm/unittests/Support/HashBuilderTest.cpp:216–266. Frame variable-length
// data before concatenating. This format uses little-endian words throughout.
export function encode(
  value: unknown,
  handles?: WeakSet<object>,
  interns?: WeakMap<object, { readonly digest: string; readonly inputDigest?: string; readonly explicit?: true }>,
  explicitOnly?: boolean,
): IEncoding {
  let bytes: Uint8Array = new Uint8Array(128);
  let view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;
  let payload: number = 0;
  let unordered: boolean = false;
  let shared: boolean = false;
  const owners: Map<object, number> = new Map();
  const active: Set<object> = new Set();
  let referenced: Set<object> | undefined;

  function reserve(count: number): number {
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      const next: Uint8Array = new Uint8Array(Math.max(offset, bytes.length * 2));
      next.set(bytes);
      bytes = next;
      view = new DataView(bytes.buffer);
    }
    return start;
  }
  function tag(kind: number): void {
    const at: number = reserve(1);
    bytes[at] = kind;
  }
  function length(count: number): void {
    const at: number = reserve(8);
    view.setFloat64(at, count, true);
  }
  function string(text: string): void {
    length(text.length);
    let at: number = reserve(text.length * 2);
    for (let i: number = 0; i < text.length; ++i, at += 2)
      view.setUint16(at, text.charCodeAt(i), true);
  }
  function binary(data: ArrayBuffer | ArrayBufferView): void {
    const buffer: ArrayBufferLike = ArrayBuffer.isView(data) ? data.buffer : data;
    const start: number = ArrayBuffer.isView(data) ? data.byteOffset : 0;
    const size: number = data.byteLength;
    shared ||= !(buffer instanceof ArrayBuffer);
    owners.set(buffer, buffer.byteLength);
    payload += size;
    const kind: string = Object.prototype.toString.call(data).slice(8, -1);
    string(kind);
    const width: number = "BYTES_PER_ELEMENT" in data ? Number(data.BYTES_PER_ELEMENT) : 1;
    length(size / width);
    const at: number = reserve(size);
    const raw: Uint8Array = new Uint8Array(buffer, start, size);
    if (width === 1 || new Uint8Array(new Uint16Array([1]).buffer)[0] === 1)
      bytes.set(raw, at);
    else for (let i: number = 0; i < size; ++i)
      bytes[at + i] = raw[i - i % width + width - 1 - i % width];
    if (kind === "Float64Array") {
      for (let i: number = at; i < at + size; i += 8)
        if (Number.isNaN(view.getFloat64(i, true)))
          view.setBigUint64(i, 0x7ff8000000000000n, true);
    } else if (kind === "Float32Array") {
      for (let i: number = at; i < at + size; i += 4)
        if (Number.isNaN(view.getFloat32(i, true)))
          view.setUint32(i, 0x7fc00000, true);
    } else if (kind === "Float16Array") {
      for (let i: number = at; i < at + size; i += 2)
        if ((view.getUint16(i, true) & 0x7fff) > 0x7c00)
          view.setUint16(i, 0x7e00, true);
    }
  }
  function write(item: unknown): void {
    if (item === null) return tag(2);
    switch (typeof item) {
      case "undefined":
        return tag(1);
      case "boolean":
        return tag(item ? 4 : 3);
      case "number": {
        tag(5);
        const at: number = reserve(8);
        if (Number.isNaN(item)) view.setBigUint64(at, 0x7ff8000000000000n, true);
        else view.setFloat64(at, item, true);
        return;
      }
      case "string":
        tag(6);
        return string(item);
      case "bigint":
        tag(11);
        return string(String(item));
      case "object":
        break;
      case "function":
      case "symbol":
        throw new TypeError("A compiler value cannot retain a function or symbol");
    }
    if (handles?.has(item)) throw new Error("A query handle escaped its request");
    const interned = interns?.get(item);
    if (interned && (!explicitOnly || interned.explicit)) {
      tag(12);
      // Always emit the immutable intern digest, never the lazily populated inputDigest,
      // so composite query keys are order-independent across cold builds and archive restores.
      string(interned.digest);
      (referenced ??= new Set()).add(item);
      return;
    }
    if (active.has(item)) throw new TypeError("Recursive compiler data");
    active.add(item);
    if (Array.isArray(item)) {
      tag(7);
      length(item.length);
      for (let i: number = 0; i < item.length; ++i)
        if (Object.hasOwn(item, i)) write(item[i]);
        else tag(0);
    } else if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      tag(8);
      binary(item);
    } else if (item instanceof Map) {
      tag(9);
      length(item.size);
      const keys: unknown[] = [...item.keys()];
      const ordered: unknown[] = keys.slice().sort(compareKeys);
      for (const [index, key] of ordered.entries()) {
        if (!Object.is(key, keys[index])) unordered = true;
        if (index && compareKeys(ordered[index - 1], key) === 0)
          throw new TypeError("Duplicate structural map key");
        write(key);
        write(item.get(key));
      }
    } else {
      const prototype: unknown = Object.getPrototypeOf(item);
      if (prototype !== null && prototype !== Object.prototype)
        throw new TypeError("Expected plain compiler data");
      tag(10);
      const keys: string[] = Object.keys(item).sort(compareKeys);
      length(keys.length);
      for (const key of keys) {
        string(key);
        write((item as Record<string, unknown>)[key]);
      }
    }
    active.delete(item);
  }
  write(value);
  return {
    bytes: bytes.subarray(0, offset), owners, overhead: offset - payload, unordered, shared,
    ...(referenced ? { interns: [...referenced] } : {}),
  };
}
