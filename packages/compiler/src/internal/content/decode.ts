import { BUFFERS } from "./BUFFERS";
import type { IBufferKind } from "./IBufferKind";
import { KIND } from "./KIND";

const IS_LITTLE_ENDIAN: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] ===
  1;

/** Read the bytes of `encode`. Give it only bytes whose digest was compared. */
export function decode(bytes: Uint8Array): unknown {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let offset: number = 0;

  /** Pass a number of bytes and give the place where they begin. */
  function take(size: number): number {
    if (size > bytes.length - offset)
      throw new RangeError("Truncated compiler data");
    offset += size;
    return offset - size;
  }

  function count(): number {
    const size: number = view.getFloat64(take(8), true);
    if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
      throw new RangeError("Invalid compiler data length");
    return size;
  }

  // A text decoder would replace one half of a surrogate pair.
  function text(): string {
    const size: number = 2 * count();
    let at: number = take(size);
    let result: string = "";
    while (at < offset) {
      const codes: number[] = [];
      for (
        const end: number = Math.min(offset, at + 2 * LETTERS);
        at < end;
        at += 2
      )
        codes.push(bytes[at]! | (bytes[at + 1]! << 8));
      result += String.fromCharCode(...codes);
    }
    return result;
  }

  function buffer(): ArrayBuffer | ArrayBufferView {
    const kind: IBufferKind | undefined = BUFFERS.get(text());
    if (!kind) throw new TypeError("Unknown compiler buffer");
    const start: number = take(count() * kind.width);
    // The `slice` of a Node `Buffer` shares the memory of its pool.
    const copy: Uint8Array<ArrayBuffer> = Uint8Array.prototype.slice.call(
      bytes,
      start,
      offset,
    );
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
      if (bytes[offset] === KIND.hole) {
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
      case KIND.undefined:
        return undefined;
      case KIND.null:
        return null;
      case KIND.false:
        return false;
      case KIND.true:
        return true;
      case KIND.number:
        return view.getFloat64(take(8), true);
      case KIND.string:
        return text();
      case KIND.list:
        return list();
      case KIND.buffer:
        return buffer();
      case KIND.map:
        return map();
      case KIND.record:
        return record();
      case KIND.bigint:
        return BigInt(text());
      default:
        throw new TypeError("Unknown compiler value");
    }
  }

  const value: unknown = read();
  if (offset !== bytes.length) throw new RangeError("Trailing compiler data");
  return value;
}

/**
 * Letters that one call takes as arguments. Each one takes 8 bytes of the stack, so a
 * call takes 32 KiB of about 1 MiB that a thread may have.
 */
const LETTERS: number = 4096;
