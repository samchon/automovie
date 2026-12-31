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
import { settlePlainDoubles } from "./settlePlainDoubles";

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
  let view: DataView;
  let offset: number = 0;
  const owners: Map<object, number> = new Map();
  const active: Set<object> = new Set();
  const parts: IPlainPart[] = [];
  /** Large objects of this value that were written before, by their digest or by the place of their bytes. */
  const digests: Map<object, string> = new Map();
  const repeats: Map<object, IWritten> = new Map();

  /** Make room for a number of bytes and give the place where they begin. */
  function reserve(count: number): number {
    work?.debit("operations", count);
    work?.debit("traversed", count);
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      let size: number = bytes.length * 2;
      while (size < offset) size *= 2;
      const prior = release;
      release = work?.reserve(size);
      try {
        work?.debit("operations", bytes.length);
        work?.debit("traversed", 2 * bytes.length);
        const next = new Uint8Array(size);
        next.set(bytes);
        bytes = next;
        view = new DataView(bytes.buffer);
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
    let rest: number = count;
    for (; rest >= 128; rest = Math.floor(rest / 128)) tag(rest % 128 + 128);
    tag(rest);
  }

  /** The lowest bit of the length says that each letter takes two bytes. */
  function string(text: string): void {
    const { length: size } = text;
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
    reserve(text.length);
    bytes[head]! |= 1;
    for (let i: number = 0, at: number = start; i < text.length; ++i) {
      const code: number = text.charCodeAt(i);
      bytes[at++] = code & 0xff;
      bytes[at++] = code >>> 8;
    }
  }

  function buffer(data: ArrayBuffer | ArrayBufferView): void {
    const name: string = Object.prototype.toString.call(data).slice(8, -1);
    const kind: IPlainBufferKind | undefined = PLAIN_BUFFERS.get(name);
    if (!kind) throw new TypeError(`Unknown buffer of plain content: ${name}`);
    const owner: ArrayBufferLike = ArrayBuffer.isView(data)
      ? data.buffer
      : data;
    const start: number = ArrayBuffer.isView(data) ? data.byteOffset : 0;
    const size: number = data.byteLength;
    const { width }: IPlainBufferKind = kind;
    owners.set(owner, owner.byteLength);
    string(name);
    length(size / width);
    const at: number = reserve(size);
    work?.debit("traversed", size);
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
    tag(PLAIN_KINDS.list);
    length(items.length);
    for (let i: number = 0; i < items.length; ++i) {
      const item: unknown = items[i];
      // Most long lists hold numbers alone.
      if (typeof item === "number") number(item);
      else if (item !== undefined || Object.hasOwn(items, i)) write(item);
      else tag(PLAIN_KINDS.hole);
    }
  }

  function number(item: number): void {
    if (item >>> 0 === item && item < WHOLE && !Object.is(item, -0)) {
      tag(PLAIN_KINDS.whole);
      return length(item);
    }
    const at: number = reserve(9);
    bytes[at] = PLAIN_KINDS.number;
    view.setFloat64(at + 1, item, true);
    settlePlainDoubles(view, at + 1, at + 9);
  }

  function map(entries: ReadonlyMap<unknown, unknown>): void {
    tag(PLAIN_KINDS.map);
    length(entries.size);
    work?.debit("dependencies", entries.size);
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
    tag(PLAIN_KINDS.record);
    const names: string[] = Object.keys(item);
    work?.debit("dependencies", names.length);
    order(names, work);
    length(names.length);
    for (const name of names) {
      string(name);
      write((item as Readonly<Record<string, unknown>>)[name]);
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
    const known: IKnownPart | undefined = active.size > 0
      ? kept?.get(item)
      : undefined;
    const start: number = offset;
    const first: number = parts.length;
    const digest: string | undefined = known?.digest ?? digests.get(item);
    if (digest !== undefined) return name(item, digest, start, first);
    if (known?.bytes) {
      const at: number = reserve(known.bytes.length);
      bytes.set(known.bytes, at);
      return note(item, null, start, first);
    }
    const written: IWritten | undefined = repeats.get(item);
    if (written !== undefined) {
      const at: number = reserve(written.end - written.start);
      bytes.copyWithin(at, written.start, written.end);
      return;
    }
    content(item);
    if (active.size === 0) return;
    if (offset - start < PLAIN_LARGE) {
      if (parts.length > first) note(item, null, start, first);
      return;
    }
    if (!kept) {
      repeats.set(item, { start, end: offset });
      return;
    }
    work?.debit("traversed", offset - start);
    work?.debit("operations", offset - start);
    const made: string = digestSha256Bytes(bytes.subarray(start, offset));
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
    if (active.has(item)) throw new TypeError("Recursive plain content");
    active.add(item);
    if (Array.isArray(item)) list(item);
    else if (item instanceof Map) map(item);
    else record(item);
    active.delete(item);
  }

  release = work?.reserve(256);
  try {
    bytes = new Uint8Array(256);
    view = new DataView(bytes.buffer);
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
  if (names.length > FEW) {
    names.sort((a: string, b: string): number => {
      work?.debit("operations");
      return a < b ? -1 : 1;
    });
    return;
  }
  for (let index: number = 1; index < names.length; ++index) {
    const name: string = names[index]!;
    let at: number = index;
    for (; at > 0; --at) {
      work?.debit("operations");
      if (names[at - 1]! <= name) break;
      names[at] = names[at - 1]!;
    }
    names[at] = name;
  }
}

/** Names up to which putting in one by one is the shorter way. It changes no byte. */
const FEW: number = 24;
