import type { IEncoding } from "./IEncoding";
import { compareKeys } from "./compareKeys";

const IS_LITTLE_ENDIAN: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
const EMPTY_OWNERS: ReadonlyMap<object, number> = new Map();

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function typedArrayKind(data: ArrayBuffer | ArrayBufferView): string {
  if (data instanceof Uint8Array) return "Uint8Array";
  if (data instanceof Float32Array) return "Float32Array";
  if (data instanceof Float64Array) return "Float64Array";
  if (data instanceof Uint32Array) return "Uint32Array";
  if (data instanceof Int32Array) return "Int32Array";
  if (data instanceof Uint16Array) return "Uint16Array";
  if (data instanceof Int16Array) return "Int16Array";
  if (data instanceof Int8Array) return "Int8Array";
  if (data instanceof Uint8ClampedArray) return "Uint8ClampedArray";
  if (data instanceof ArrayBuffer) return "ArrayBuffer";
  if (data instanceof DataView) return "DataView";
  if (data instanceof BigInt64Array) return "BigInt64Array";
  if (data instanceof BigUint64Array) return "BigUint64Array";
  return Object.prototype.toString.call(data).slice(8, -1);
}

// LLVM 7d9aa87dfaff llvm/include/llvm/Support/HashBuilder.h:146–201 and
// llvm/unittests/Support/HashBuilderTest.cpp:216–266. Frame variable-length
// data before concatenating. This format uses little-endian words throughout.
export function encode(
  value: unknown,
  handles?: WeakSet<object>,
  interns?: {
    get(item: object): { readonly digest: string; readonly inputDigest?: string; readonly explicit?: true } | undefined;
  },
  explicitOnly?: boolean,
): IEncoding {
  let bytes: Uint8Array = new Uint8Array(256);
  let view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;
  let payload: number = 0;
  let unordered: boolean = false;
  let shared: boolean = false;
  let owners: Map<object, number> | undefined;
  let rootObject: object | undefined;
  let active: Set<object> | undefined;
  let referenced: Set<object> | undefined;

  function grow(needed: number): void {
    let nextLength: number = bytes.length * 2;
    while (nextLength < needed) nextLength *= 2;
    const next: Uint8Array = new Uint8Array(nextLength);
    next.set(bytes);
    bytes = next;
    view = new DataView(bytes.buffer);
  }
  function reserve(count: number): number {
    const start: number = offset;
    const next: number = start + count;
    if (next > bytes.length) grow(next);
    offset = next;
    return start;
  }
  function tag(kind: number): void {
    if (offset >= bytes.length) grow(offset + 1);
    bytes[offset++] = kind;
  }
  function length(count: number): void {
    const at: number = offset;
    const next: number = at + 8;
    if (next > bytes.length) grow(next);
    view.setFloat64(at, count, true);
    offset = next;
  }
  function string(text: string): void {
    const len: number = text.length;
    const byteLen: number = len * 2;
    let at: number = offset;
    const next: number = at + 8 + byteLen;
    if (next > bytes.length) grow(next);
    view.setFloat64(at, len, true);
    at += 8;
    for (let i: number = 0; i < len; ++i) {
      const code: number = text.charCodeAt(i);
      bytes[at++] = code & 0xff;
      bytes[at++] = code >>> 8;
    }
    offset = next;
  }
  function binary(data: ArrayBuffer | ArrayBufferView): void {
    let buffer: ArrayBufferLike;
    let start: number;
    if (ArrayBuffer.isView(data)) {
      buffer = data.buffer;
      start = data.byteOffset;
    } else {
      buffer = data;
      start = 0;
    }
    const size: number = data.byteLength;
    shared ||= !(buffer instanceof ArrayBuffer);
    (owners ??= new Map()).set(buffer, buffer.byteLength);
    payload += size;
    const kind: string = typedArrayKind(data);
    string(kind);
    const width: number = "BYTES_PER_ELEMENT" in data ? Number(data.BYTES_PER_ELEMENT) : 1;
    length(size / width);
    const at: number = reserve(size);
    const raw: Uint8Array = new Uint8Array(buffer, start, size);
    if (width === 1 || IS_LITTLE_ENDIAN)
      bytes.set(raw, at);
    else for (let i: number = 0; i < size; ++i)
      bytes[at + i] = raw[i - i % width + width - 1 - i % width];
    if (data instanceof Float64Array) {
      for (let i: number = 0; i < data.length; ++i)
        if (Number.isNaN(data[i]))
          view.setBigUint64(at + i * 8, 0x7ff8000000000000n, true);
    } else if (data instanceof Float32Array) {
      for (let i: number = 0; i < data.length; ++i)
        if (Number.isNaN(data[i]))
          view.setUint32(at + i * 4, 0x7fc00000, true);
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
        const at: number = offset;
        const next: number = at + 9;
        if (next > bytes.length) grow(next);
        bytes[at] = 5;
        if (Number.isNaN(item)) view.setBigUint64(at + 1, 0x7ff8000000000000n, true);
        else view.setFloat64(at + 1, item, true);
        offset = next;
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
    if (rootObject === undefined) {
      rootObject = item;
    } else {
      if (item === rootObject || active?.has(item)) throw new TypeError("Recursive compiler data");
      (active ??= new Set()).add(item);
    }
    if (Array.isArray(item)) {
      tag(7);
      length(item.length);
      for (let i: number = 0; i < item.length; ++i) {
        const element: unknown = item[i];
        if (element !== undefined || Object.hasOwn(item, i)) write(element);
        else tag(0);
      }
    } else if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      tag(8);
      binary(item);
    } else if (item instanceof Map) {
      tag(9);
      length(item.size);
      if (item.size <= 1) {
        for (const [key, entry] of item) {
          write(key);
          write(entry);
        }
      } else {
        const keys: unknown[] = [...item.keys()];
        const ordered: unknown[] = keys.slice().sort(compareKeys);
        for (let index: number = 0; index < ordered.length; ++index) {
          const key: unknown = ordered[index];
          if (!Object.is(key, keys[index])) unordered = true;
          if (index && compareKeys(ordered[index - 1], key) === 0)
            throw new TypeError("Duplicate structural map key");
          write(key);
          write(item.get(key));
        }
      }
    } else {
      const prototype: unknown = Object.getPrototypeOf(item);
      if (prototype !== null && prototype !== Object.prototype)
        throw new TypeError("Expected plain compiler data");
      tag(10);
      const keys: string[] = Object.keys(item);
      const count: number = keys.length;
      if (count > 1) {
        let sorted: boolean = true;
        for (let i: number = 1; i < count; ++i) {
          if (keys[i - 1]! > keys[i]!) {
            sorted = false;
            break;
          }
        }
        if (!sorted) keys.sort(compareStrings);
      }
      length(count);
      const record = item as Record<string, unknown>;
      for (let i: number = 0; i < count; ++i) {
        const key: string = keys[i]!;
        string(key);
        write(record[key]);
      }
    }
    if (rootObject === item) rootObject = undefined;
    else active!.delete(item);
  }
  write(value);
  return {
    bytes: bytes.subarray(0, offset), owners: owners ?? EMPTY_OWNERS, overhead: offset - payload, unordered, shared,
    ...(referenced ? { interns: [...referenced] } : {}),
  };
}
