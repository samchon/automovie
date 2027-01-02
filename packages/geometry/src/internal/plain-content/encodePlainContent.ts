import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { IS_LITTLE_ENDIAN } from "../array-archive/IS_LITTLE_ENDIAN";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import type { IKnownPart } from "./IKnownPart";
import type { IPlainBufferKind } from "./IPlainBufferKind";
import type { IPlainEncoding } from "./IPlainEncoding";
import type { IPlainPart } from "./IPlainPart";
import { PLAIN_BUFFERS } from "./PLAIN_BUFFERS";
import { PLAIN_KINDS } from "./PLAIN_KINDS";
import { PLAIN_LARGE } from "./PLAIN_LARGE";
import { comparePlainKeys } from "./comparePlainKeys";
import { placeInPlainContent } from "./placeInPlainContent";

// Synchronous 8-byte binary64 conversion scratch; all 8 bytes are written before
// reading with no caller callbacks between write and read.
const SCRATCH_BUFFER: ArrayBuffer = new ArrayBuffer(8);
const SCRATCH_F64: Float64Array = new Float64Array(SCRATCH_BUFFER);
const SCRATCH_U8: Uint8Array = new Uint8Array(SCRATCH_BUFFER);

/**
 * Write plain data as bytes, so that equal content gives equal bytes.
 *
 * The length stands before whatever can have different lengths, and every word is
 * written from its lowest byte. A length and a whole number below 2^28 take seven bits a
 * byte, and a text takes one byte a letter where each letter fits in one. What names a
 * value has to be digested, and most of a record is its names, lengths and zeros.
 *
 * A value that `handles` holds is refused.
 * A function, a symbol or an object of a class is refused with its place.
 *
 * With `kept` the bytes only name the value and cannot be decoded. The value itself is
 * written in full, and each object in it that is large by its own bytes as the digest of
 * them. So the content alone decides the form, and what is known of a part by `kept` only
 * saves writing it. A `null` there says that the part is not large. With the bytes of such
 * a part beside it, the part is not read again. A large object that stands at several places of
 * the value is read at the first of them alone, with or without `kept`.
 *
 * @reference [LLVM](https://github.com/llvm/llvm-project): data of variable length is
 *   framed before it is joined.
 * @reference [DWARF 5](https://dwarfstd.org/doc/DWARF5.pdf), section 7.6: unsigned LEB128.
 */
export function encodePlainContent(
  value: unknown,
  handles?: WeakSet<object>,
  kept?: { get(item: object): IKnownPart | undefined },
  work?: IAutoMovieWorkObserver,
): IPlainEncoding {
  // A start and no limit: the buffer doubles whenever it is full.
  let release: (() => void) | undefined;
  let bytes: Uint8Array;
  let offset: number = 0;
  const owners: Map<object, number> = new Map();
  const activeStack: object[] = [];
  let activeSet: Set<object> | undefined;
  const parts: IPlainPart[] = [];
  /** Large objects of this value that were written before, by their digest or by the place of their bytes. */
  let digests: Map<object, string> | undefined;
  let repeats: Map<object, IWritten> | undefined;

  /** Make room for a number of bytes and give the place where they begin. */
  function reserve(count: number): number {
    if (work !== undefined) {
      work.debit("operations", count);
      work.debit("traversed", count);
    }
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      let size: number = bytes.length * 2;
      while (size < offset) size *= 2;
      const prior = release;
      release = work?.reserve(size);
      try {
        if (work !== undefined) {
          work.debit("operations", bytes.length);
          work.debit("traversed", 2 * bytes.length);
        }
        const next = new Uint8Array(size);
        next.set(bytes);
        bytes = next;
      } finally {
        prior?.();
      }
    }
    return start;
  }

  function tag(kind: number): void {
    const at: number = reserve(1);
    bytes[at] = kind;
  }

  function length(count: number): void {
    if (count < 128) {
      const at: number = reserve(1);
      bytes[at] = count;
      return;
    }
    let rest: number = count;
    for (; rest >= 128; rest = Math.floor(rest / 128)) tag(rest % 128 + 128);
    tag(rest);
  }

  /** The lowest bit of the length says that each letter takes two bytes. */
  function string(text: string): void {
    const size: number = text.length;
    if (size < 64) {
      const head: number = reserve(1 + size);
      bytes[head] = size << 1;
      let at: number = head + 1;
      for (let i: number = 0; i < size; ++i) {
        const code: number = text.charCodeAt(i);
        if (code > 0xff) return wide(text, head, head + 1);
        bytes[at++] = code;
      }
      return;
    }
    const head: number = offset;
    length(2 * size);
    let at: number = reserve(size);
    for (let i: number = 0; i < size; ++i) {
      const code: number = text.charCodeAt(i);
      if (code > 0xff) return wide(text, head, at - i);
      bytes[at++] = code;
    }
  }

  function wide(text: string, head: number, start: number): void {
    const size: number = text.length;
    reserve(size);
    bytes[head]! |= 1;
    for (let i: number = 0, at: number = start; i < size; ++i) {
      const code: number = text.charCodeAt(i);
      bytes[at++] = code & 0xff;
      bytes[at++] = code >>> 8;
    }
  }

  function buffer(data: ArrayBuffer | ArrayBufferView): void {
    let name: string;
    let width: number;
    let settleKind: 0 | 1 | 2 | 3 = 0;
    let fallbackKind: IPlainBufferKind | undefined;
    if (data instanceof Float64Array) {
      name = "Float64Array";
      width = 8;
      settleKind = 2;
    } else if (data instanceof Float32Array) {
      name = "Float32Array";
      width = 4;
      settleKind = 1;
    } else if (data instanceof Uint8Array) {
      name = "Uint8Array";
      width = 1;
    } else if (data instanceof Int32Array) {
      name = "Int32Array";
      width = 4;
    } else if (data instanceof Uint32Array) {
      name = "Uint32Array";
      width = 4;
    } else if (data instanceof Uint16Array) {
      name = "Uint16Array";
      width = 2;
    } else if (data instanceof Int16Array) {
      name = "Int16Array";
      width = 2;
    } else if (data instanceof Int8Array) {
      name = "Int8Array";
      width = 1;
    } else if (data instanceof Uint8ClampedArray) {
      name = "Uint8ClampedArray";
      width = 1;
    } else if (data instanceof BigUint64Array) {
      name = "BigUint64Array";
      width = 8;
    } else if (data instanceof BigInt64Array) {
      name = "BigInt64Array";
      width = 8;
    } else if (data instanceof ArrayBuffer) {
      name = "ArrayBuffer";
      width = 1;
    } else if (data instanceof DataView) {
      name = "DataView";
      width = 1;
    } else {
      name = Object.prototype.toString.call(data).slice(8, -1);
      fallbackKind = PLAIN_BUFFERS.get(name);
      if (!fallbackKind) throw new TypeError(`Unknown buffer of plain content: ${name}`);
      width = fallbackKind.width;
      if (fallbackKind.settle !== undefined) settleKind = 3;
    }
    const owner: ArrayBufferLike = ArrayBuffer.isView(data) ? data.buffer : data;
    const start: number = ArrayBuffer.isView(data) ? data.byteOffset : 0;
    const size: number = data.byteLength;
    owners.set(owner, owner.byteLength);
    string(name);
    length(size / width);
    const at: number = reserve(size);
    if (work !== undefined) work.debit("traversed", size);
    const raw: Uint8Array = data instanceof Uint8Array
      ? data
      : new Uint8Array(owner, start, size);
    if (width === 1 || IS_LITTLE_ENDIAN) bytes.set(raw, at);
    else for (let i: number = 0; i < size; ++i)
      bytes[at + i] = raw[i - i % width + width - 1 - i % width]!;
    if (settleKind === 2) {
      const arr: Float64Array = data as Float64Array;
      const count: number = arr.length;
      for (let i: number = 0; i < count; ++i) {
        const v: number = arr[i]!;
        if (Object.is(v, NaN)) {
          const p: number = at + (i << 3);
          bytes[p] = 0;
          bytes[p + 1] = 0;
          bytes[p + 2] = 0;
          bytes[p + 3] = 0;
          bytes[p + 4] = 0;
          bytes[p + 5] = 0;
          bytes[p + 6] = 0xf8;
          bytes[p + 7] = 0x7f;
        }
      }
    } else if (settleKind === 1) {
      const arr: Float32Array = data as Float32Array;
      const count: number = arr.length;
      for (let i: number = 0; i < count; ++i) {
        const v: number = arr[i]!;
        if (Object.is(v, NaN)) {
          const p: number = at + (i << 2);
          bytes[p] = 0;
          bytes[p + 1] = 0;
          bytes[p + 2] = 0xc0;
          bytes[p + 3] = 0x7f;
        }
      }
    } else if (settleKind === 3 && fallbackKind?.settle !== undefined) {
      fallbackKind.settle(new DataView(bytes.buffer), at, at + size);
    }
  }

  function list(items: readonly unknown[]): void {
    const count: number = items.length;
    tag(PLAIN_KINDS.list);
    length(count);
    for (let i: number = 0; i < count; ++i) {
      const item: unknown = items[i];
      // Most long lists hold numbers alone.
      if (typeof item === "number") number(item);
      else if (item !== undefined || Object.hasOwn(items, i)) write(item);
      else tag(PLAIN_KINDS.hole);
    }
  }

  function number(item: number): void {
    if (item >>> 0 === item && item < WHOLE && !Object.is(item, -0)) {
      if (item < 128) {
        const at: number = reserve(2);
        bytes[at] = PLAIN_KINDS.whole;
        bytes[at + 1] = item;
        return;
      }
      if (item < 16384) {
        const at: number = reserve(3);
        bytes[at] = PLAIN_KINDS.whole;
        bytes[at + 1] = (item & 127) | 128;
        bytes[at + 2] = item >>> 7;
        return;
      }
      tag(PLAIN_KINDS.whole);
      return length(item);
    }
    const at: number = reserve(9);
    bytes[at] = PLAIN_KINDS.number;
    if (Object.is(item, NaN)) {
      bytes[at + 1] = 0;
      bytes[at + 2] = 0;
      bytes[at + 3] = 0;
      bytes[at + 4] = 0;
      bytes[at + 5] = 0;
      bytes[at + 6] = 0;
      bytes[at + 7] = 0xf8;
      bytes[at + 8] = 0x7f;
      return;
    }
    SCRATCH_F64[0] = item;
    if (IS_LITTLE_ENDIAN) {
      bytes[at + 1] = SCRATCH_U8[0]!;
      bytes[at + 2] = SCRATCH_U8[1]!;
      bytes[at + 3] = SCRATCH_U8[2]!;
      bytes[at + 4] = SCRATCH_U8[3]!;
      bytes[at + 5] = SCRATCH_U8[4]!;
      bytes[at + 6] = SCRATCH_U8[5]!;
      bytes[at + 7] = SCRATCH_U8[6]!;
      bytes[at + 8] = SCRATCH_U8[7]!;
    } else {
      bytes[at + 1] = SCRATCH_U8[7]!;
      bytes[at + 2] = SCRATCH_U8[6]!;
      bytes[at + 3] = SCRATCH_U8[5]!;
      bytes[at + 4] = SCRATCH_U8[4]!;
      bytes[at + 5] = SCRATCH_U8[3]!;
      bytes[at + 6] = SCRATCH_U8[2]!;
      bytes[at + 7] = SCRATCH_U8[1]!;
      bytes[at + 8] = SCRATCH_U8[0]!;
    }
  }

  function map(entries: ReadonlyMap<unknown, unknown>): void {
    tag(PLAIN_KINDS.map);
    length(entries.size);
    if (work !== undefined) work.debit("dependencies", entries.size);
    const keys: unknown[] = [...entries.keys()].sort(work ? (a, b) => {
      work.debit("operations");
      return comparePlainKeys(a, b);
    } : comparePlainKeys);
    for (let i: number = 0; i < keys.length; ++i) {
      if (i > 0 && comparePlainKeys(keys[i - 1], keys[i]) === 0)
        throw new TypeError("Duplicate structural map key");
      write(keys[i]);
      write(entries.get(keys[i]));
    }
  }

  function record(item: object): void {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype !== null && prototype !== Object.prototype)
      throw new TypeError(
        `Expected plain content${placeInPlainContent(value, item)}`,
      );
    const names: string[] = Object.keys(item);
    const count: number = names.length;
    if (work !== undefined) work.debit("dependencies", count);
    if (count < 128) {
      const at: number = reserve(2);
      bytes[at] = PLAIN_KINDS.record;
      bytes[at + 1] = count;
    } else {
      tag(PLAIN_KINDS.record);
      length(count);
    }
    if (count === 0) return;
    if (count === 2) {
      if (work !== undefined) work.debit("operations");
      const first: string = names[0]!;
      const second: string = names[1]!;
      if (first > second) {
        names[0] = second;
        names[1] = first;
      }
    } else if (count > 2) {
      order(names, work);
    }
    const fields: Readonly<Record<string, unknown>> = item as Readonly<Record<string, unknown>>;
    for (let i: number = 0; i < count; ++i) {
      const key: string = names[i]!;
      string(key);
      write(fields[key]);
    }
  }

  function write(item: unknown): void {
    if (item === null) return tag(PLAIN_KINDS.null);
    switch (typeof item) {
      case "undefined":
        return tag(PLAIN_KINDS.undefined);
      case "boolean":
        return tag(item ? PLAIN_KINDS.true : PLAIN_KINDS.false);
      case "number":
        return number(item);
      case "string":
        tag(PLAIN_KINDS.string);
        return string(item);
      case "bigint":
        tag(PLAIN_KINDS.bigint);
        return string(String(item));
      case "object":
        break;
      case "function":
      case "symbol":
        throw new TypeError(
          `Plain content cannot hold a function or symbol${placeInPlainContent(value, item)}`,
        );
    }
    if (handles?.has(item)) throw new Error("A handle escaped its owner");
    // Nothing encloses the value itself.
    const nested: boolean = activeStack.length > 0;
    const known: IKnownPart | undefined = nested
      ? kept?.get(item)
      : undefined;
    const start: number = offset;
    const first: number = parts.length;
    const digest: string | undefined = known?.digest ?? digests?.get(item);
    if (digest !== undefined) return name(item, digest, start, first);
    if (known?.bytes) {
      const at: number = reserve(known.bytes.length);
      bytes.set(known.bytes, at);
      return note(item, null, start, first);
    }
    const written: IWritten | undefined = repeats?.get(item);
    if (written !== undefined) {
      const at: number = reserve(written.end - written.start);
      bytes.copyWithin(at, written.start, written.end);
      return;
    }
    content(item);
    if (!nested) return;
    if (offset - start < PLAIN_LARGE) {
      if (parts.length > first) note(item, null, start, first);
      return;
    }
    if (!kept) {
      repeats ??= new Map();
      repeats.set(item, { start, end: offset });
      return;
    }
    if (work !== undefined) {
      work.debit("traversed", offset - start);
      work.debit("operations", offset - start);
    }
    const made: string = digestSha256Bytes(bytes.subarray(start, offset));
    digests ??= new Map();
    digests.set(item, made);
    offset = start;
    // Whoever knows this part asks for nothing in it.
    parts.length = first;
    name(item, made, start, first);
  }

  function name(item: object, digest: string, start: number, first: number): void {
    tag(PLAIN_KINDS.digested);
    string(digest);
    note(item, digest, start, first);
  }

  function note(item: object, digest: string | null, start: number, first: number): void {
    parts.push({ item, digest, start, end: offset, first });
  }

  function content(item: object): void {
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      tag(PLAIN_KINDS.buffer);
      return buffer(item);
    }
    if (activeSet !== undefined) {
      if (activeSet.has(item)) throw new TypeError("Recursive plain content");
      activeStack.push(item);
      activeSet.add(item);
    } else {
      for (let i: number = 0; i < activeStack.length; ++i)
        if (activeStack[i] === item) throw new TypeError("Recursive plain content");
      activeStack.push(item);
      if (activeStack.length > 8) activeSet = new Set(activeStack);
    }
    if (Array.isArray(item)) list(item);
    else if (item instanceof Map) map(item);
    else record(item);
    activeStack.pop();
    activeSet?.delete(item);
  }

  release = work?.reserve(256);
  try {
    bytes = new Uint8Array(256);
    write(value);
    return { bytes: bytes.subarray(0, offset), owners, parts };
  } finally {
    release?.();
  }
}

/** Where the bytes of an object stand. */
interface IWritten {
  readonly start: number;
  readonly end: number;
}

/** Whole numbers below 2^28 take at most four bytes, and a greater one is written as any other number. */
const WHOLE: number = 0x10000000;

/** Order names by their code units. Those of a record are unlike each other and mostly few, so each is put in at its place. */
function order(names: string[], work?: IAutoMovieWorkObserver): void {
  const count: number = names.length;
  if (count > FEW) {
    names.sort(work !== undefined ? (a: string, b: string): number => {
      work.debit("operations");
      return a < b ? -1 : 1;
    } : (a: string, b: string): number => (a < b ? -1 : 1));
    return;
  }
  if (work !== undefined) {
    for (let index: number = 1; index < count; ++index) {
      const name: string = names[index]!;
      let at: number = index;
      for (; at > 0; --at) {
        work.debit("operations");
        if (names[at - 1]! <= name) break;
        names[at] = names[at - 1]!;
      }
      names[at] = name;
    }
    return;
  }
  for (let index: number = 1; index < count; ++index) {
    const name: string = names[index]!;
    let at: number = index;
    while (at > 0 && names[at - 1]! > name) {
      names[at] = names[at - 1]!;
      --at;
    }
    names[at] = name;
  }
}

/** Names up to which putting in one by one is the shorter way. It changes no byte. */
const FEW: number = 24;
