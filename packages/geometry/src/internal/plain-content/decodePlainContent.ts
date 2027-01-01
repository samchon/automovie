import { IS_LITTLE_ENDIAN } from "../array-archive/IS_LITTLE_ENDIAN";
import type { IPlainBufferKind } from "./IPlainBufferKind";
import { PLAIN_BUFFERS } from "./PLAIN_BUFFERS";
import { PLAIN_KINDS } from "./PLAIN_KINDS";

/**
 * Read the bytes of `encodePlainContent`. Give it only bytes whose digest was compared.
 * @param allocate Reserve each backing store before copying. Its optional callback receives
 *   the owned buffer after copying so the reservation can follow retained storage.
 */
export function decodePlainContent(
  bytes: Uint8Array,
  allocate?: ((byteLength: number) => void) | ((byteLength: number) => (buffer: ArrayBufferLike) => void),
): unknown {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let offset: number = 0;

  /** Pass a number of bytes and give the place where they begin. */
  function take(size: number): number {
    if (size > bytes.length - offset)
      throw new RangeError("Truncated plain content");
    offset += size;
    return offset - size;
  }

  /** Read a number of seven bits a byte. */
  function whole(): number {
    let result: number = 0;
    for (let unit: number = 1; unit <= Number.MAX_SAFE_INTEGER; unit *= 128) {
      const byte: number = bytes[take(1)]!;
      result += (byte % 128) * unit;
      if (byte < 128) return result;
    }
    throw new RangeError("Invalid plain content length");
  }

  function count(): number {
    const size: number = whole();
    if (size > bytes.length - offset)
      throw new RangeError("Invalid plain content length");
    return size;
  }

  // A text decoder would replace one half of a surrogate pair.
  function text(): string {
    const head: number = whole();
    const width: number = 1 + head % 2;
    let at: number = take(Math.floor(head / 2) * width);
    let result: string = "";
    while (at < offset) {
      const codes: number[] = [];
      for (
        const end: number = Math.min(offset, at + width * LETTERS);
        at < end;
        at += width
      )
        codes.push(width === 1 ? bytes[at]! : bytes[at]! | (bytes[at + 1]! << 8));
      result += String.fromCharCode(...codes);
    }
    return result;
  }

  function buffer(): ArrayBuffer | ArrayBufferView {
    const kind: IPlainBufferKind | undefined = PLAIN_BUFFERS.get(text());
    if (!kind) throw new TypeError("Unknown buffer of plain content");
    const start: number = take(count() * kind.width);
    // The `slice` of a Node `Buffer` shares the memory of its pool.
    const retain = allocate?.(offset - start);
    const copy: Uint8Array<ArrayBuffer> = Uint8Array.prototype.slice.call(
      bytes,
      start,
      offset,
    );
    if (typeof retain === "function") retain(copy.buffer);
    if (kind.width > 1 && !IS_LITTLE_ENDIAN)
      for (let i: number = 0; i < copy.length; i += kind.width)
        copy.subarray(i, i + kind.width).reverse();
    return kind.create(copy.buffer);
  }

  function list(): unknown[] {
    // It grows as it is read. Nested lists could each claim all bytes that are left.
    const values: unknown[] = [];
    const size: number = count();
    for (let i: number = 0; i < size; ++i)
      if (bytes[offset] === PLAIN_KINDS.hole) {
        ++offset;
        values.length = i + 1;
      } else values.push(read());
    return values;
  }

  function map(): Map<unknown, unknown> {
    const entries: Map<unknown, unknown> = new Map();
    const size: number = count();
    for (let i: number = 0; i < size; ++i) entries.set(read(), read());
    return entries;
  }

  function record(): Record<string, unknown> {
    const fields: Record<string, unknown> = {};
    const size: number = count();
    for (let i: number = 0; i < size; ++i) {
      const name: string = text();
      const value: unknown = read();
      // An assignment under this name would set the prototype.
      if (name === "__proto__")
        Object.defineProperty(fields, name, { value, writable: true, enumerable: true, configurable: true });
      else fields[name] = value;
    }
    return fields;
  }

  function read(): unknown {
    switch (bytes[take(1)]) {
      case PLAIN_KINDS.undefined:
        return undefined;
      case PLAIN_KINDS.null:
        return null;
      case PLAIN_KINDS.false:
        return false;
      case PLAIN_KINDS.true:
        return true;
      case PLAIN_KINDS.number:
        return view.getFloat64(take(8), true);
      case PLAIN_KINDS.whole:
        return whole();
      case PLAIN_KINDS.string:
        return text();
      case PLAIN_KINDS.list:
        return list();
      case PLAIN_KINDS.buffer:
        return buffer();
      case PLAIN_KINDS.map:
        return map();
      case PLAIN_KINDS.record:
        return record();
      case PLAIN_KINDS.bigint:
        return BigInt(text());
      default:
        throw new TypeError("Unknown value of plain content");
    }
  }

  const value: unknown = read();
  if (offset !== bytes.length) throw new RangeError("Trailing plain content");
  return value;
}

/**
 * Letters that one call takes as arguments. Each one takes 8 bytes of the stack, so a
 * call takes 32 KiB of about 1 MiB that a thread may have.
 */
const LETTERS: number = 4096;
