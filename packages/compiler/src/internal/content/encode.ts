import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { BUFFERS } from "./BUFFERS";
import type { IBufferKind } from "./IBufferKind";
import type { IEncoding } from "./IEncoding";
import { KIND } from "./KIND";
import { LARGE } from "./LARGE";
import { compareKeys } from "./compareKeys";

const IS_LITTLE_ENDIAN: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] ===
  1;

/**
 * Write plain data as bytes, so that equal content gives equal bytes.
 *
 * The length stands before whatever can have different lengths, and every word is
 * written from its lowest byte. A value that `handles` holds is refused.
 *
 * With `kept` the bytes only name the value and cannot be decoded. The value itself is
 * written in full, and each object in it that is large by its own bytes as the digest of
 * them. So the content alone decides the form, and what is known of a part by `kept` only
 * saves writing it. A `null` there says that the part is not large.
 *
 * @reference llvm/llvm-project 7d9aa87dfaff (Apache-2.0 with LLVM exceptions),
 *   `llvm/include/llvm/Support/HashBuilder.h` lines 146 to 201. The method is taken: data
 *   of variable length is framed before it is joined.
 */
export function encode(
  value: unknown,
  handles?: WeakSet<object>,
  kept?: { get(item: object): { readonly digest: string | null } | undefined },
): IEncoding {
  // A start and no limit: the buffer doubles whenever it is full.
  let bytes: Uint8Array = new Uint8Array(256);
  let view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;
  let payload: number = 0;
  const owners: Map<object, number> = new Map();
  const active: Set<object> = new Set();

  /** Make room for a number of bytes and give the place where they begin. */
  function reserve(count: number): number {
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      let size: number = bytes.length * 2;
      while (size < offset) size *= 2;
      const next: Uint8Array = new Uint8Array(size);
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
    for (let i: number = 0; i < text.length; ++i) {
      const code: number = text.charCodeAt(i);
      bytes[at++] = code & 0xff;
      bytes[at++] = code >>> 8;
    }
  }

  function buffer(data: ArrayBuffer | ArrayBufferView): void {
    const name: string = Object.prototype.toString.call(data).slice(8, -1);
    const kind: IBufferKind | undefined = BUFFERS.get(name);
    if (!kind) throw new TypeError(`Unknown compiler buffer: ${name}`);
    const owner: ArrayBufferLike = ArrayBuffer.isView(data)
      ? data.buffer
      : data;
    const start: number = ArrayBuffer.isView(data) ? data.byteOffset : 0;
    const size: number = data.byteLength;
    const { width }: IBufferKind = kind;
    owners.set(owner, owner.byteLength);
    payload += size;
    string(name);
    length(size / width);
    const at: number = reserve(size);
    const raw: Uint8Array = new Uint8Array(owner, start, size);
    if (width === 1 || IS_LITTLE_ENDIAN) bytes.set(raw, at);
    else for (let i: number = 0; i < size; ++i)
      bytes[at +
      i] = raw[i - i % width + width -
      1 -
      i % width]!;
    kind.settle?.(view, at, at + size);
  }

  function list(items: readonly unknown[]): void {
    tag(KIND.list);
    length(items.length);
    for (let i: number = 0; i < items.length; ++i)
      if (items[i] !== undefined || Object.hasOwn(items, i)) write(items[i]);
      else tag(KIND.hole);
  }

  function map(entries: ReadonlyMap<unknown, unknown>): void {
    tag(KIND.map);
    length(entries.size);
    const keys: unknown[] = [...entries.keys()].sort(compareKeys);
    for (let i: number = 0; i < keys.length; ++i) {
      if (i > 0 && compareKeys(keys[i - 1], keys[i]) === 0)
        throw new TypeError("Duplicate structural map key");
      write(keys[i]);
      write(entries.get(keys[i]));
    }
  }

  function record(item: object): void {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype !== null && prototype !== Object.prototype)
      throw new TypeError("Expected plain compiler data");
    tag(KIND.record);
    // By code units. The names of a record are unlike each other.
    const names: string[] = Object.keys(item).sort(
      (a: string, b: string): number => (a < b ? -1 : 1),
    );
    length(names.length);
    for (const name of names) {
      string(name);
      write((item as Readonly<Record<string, unknown>>)[name]);
    }
  }

  function write(item: unknown): void {
    if (item === null) return tag(KIND.null);
    switch (typeof item) {
      case "undefined":
        return tag(KIND.undefined);
      case "boolean":
        return tag(item ? KIND.true : KIND.false);
      case "number": {
        tag(KIND.number);
        const at: number = reserve(8);
        if (Number.isNaN(item))
          view.setBigUint64(at, 0x7ff8000000000000n, true);
        else view.setFloat64(at, item, true);
        return;
      }
      case "string":
        tag(KIND.string);
        return string(item);
      case "bigint":
        tag(KIND.bigint);
        return string(String(item));
      case "object":
        break;
      case "function":
      case "symbol":
        throw new TypeError(
          "A compiler value cannot retain a function or symbol",
        );
    }
    if (handles?.has(item))
      throw new Error("A query handle escaped its request");
    // Nothing encloses the value itself.
    const known: string | null | undefined = active.size > 0
      ? kept?.get(item)?.digest
      : undefined;
    if (known) return name(known);
    const [start, paid]: readonly [number, number] = [offset, payload];
    content(item);
    if (!kept || active.size === 0 || offset - start < LARGE) return;
    const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
      bytes.subarray(start, offset),
    );
    offset = start;
    payload = paid;
    name(digest);
  }

  function name(digest: string): void {
    tag(KIND.digested);
    string(digest);
  }

  function content(item: object): void {
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      tag(KIND.buffer);
      return buffer(item);
    }
    if (active.has(item)) throw new TypeError("Recursive compiler data");
    active.add(item);
    if (Array.isArray(item)) list(item);
    else if (item instanceof Map) map(item);
    else record(item);
    active.delete(item);
  }

  write(value);
  return {
    bytes: bytes.subarray(0, offset),
    owners,
    overhead: offset - payload,
  };
}
