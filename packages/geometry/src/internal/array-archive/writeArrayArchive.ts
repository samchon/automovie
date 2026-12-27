import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayReference } from "./IArrayReference";
import type { IWriteArrayArchiveProps } from "./IWriteArrayArchiveProps";
import { digestArchive } from "./digestArchive";
import { littleEndian } from "./littleEndian";
import { packArray } from "./packArray";
import { pointerTo } from "./pointerTo";

/**
 * Write a document with its typed arrays into one file.
 *
 * The file has the layout of safetensors: eight bytes with the length of the header,
 * the header in JSON with the place of every array, and the arrays, each at a
 * multiple of eight bytes. SHA-256 of all this ends it. An array stands under its
 * JSON Pointer, and in the document a reference takes its place, which tells how it
 * is packed.
 *
 * @reference [safetensors](https://github.com/huggingface/safetensors): the layout of
 * the header and the arrays
 * @throws {Error} For a file above its size, a value that is no data, or a stride that
 *   is no whole number of at least 1.
 */
export function writeArrayArchive({
  document,
  metadata = {},
  forms,
  maximumBytes,
  deflate,
  digest = digestArchive,
}: IWriteArrayArchiveProps): Uint8Array<ArrayBuffer> {
  if (Object.hasOwn(metadata, "document"))
    throw new Error("The name `document` is taken in the metadata of an archive.");
  const places: Record<string, IPlace> = {};
  const parts: IPart[] = [];
  let size: number = 0;

  const store = (value: unknown, pointer: string): unknown => {
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "boolean"
    )
      return value;
    if (typeof value === "number") {
      if (Object.is(value, -0)) return { $number: "-0" };
      const word: string | undefined = SPECIAL_NUMBERS.get(value);
      return word === undefined ? value : { $number: word };
    }
    if (ArrayBuffer.isView(value)) return storeArray(value, pointer);
    if (Array.isArray(value))
      return Array.from(value, (element: unknown, i: number): unknown =>
        element === undefined ? null : store(element, pointerTo(pointer, i)),
      );
    if (!isPlain(value))
      throw new Error(`The value at "${pointer}" is no data that a file can hold.`);
    const stored: Record<string, unknown> = Object.fromEntries(
      Object.entries(value)
        .filter(([, member]) => member !== undefined)
        .map(([key, member]) => [key, store(member, pointerTo(pointer, key))]),
    );
    // An object that looks like a sign of the file is wrapped by one.
    return ["$array", "$number", "$object"].some((sign) =>
      Object.hasOwn(stored, sign),
    )
      ? { $object: stored }
      : stored;
  };

  const storeArray = (
    value: ArrayBufferView,
    pointer: string,
  ): IArrayReference => {
    const type: string = Object.prototype.toString.call(value).slice(8, -1);
    const kind = ARCHIVE_ARRAYS.get(type);
    if (kind === undefined)
      throw new Error(`The ${type} at "${pointer}" is no array that a file can hold.`);
    const array: ArchiveArray = value as ArchiveArray;
    const form = forms?.get(value) ?? {};
    const { stride = 1 } = form;
    if (!Number.isSafeInteger(stride) || stride < 1)
      throw new Error(`The stride of the array at "${pointer}" is ${stride}.`);
    const packed =
      deflate === undefined ? null : packArray(type, array, form, deflate);
    const bytes: Uint8Array =
      packed?.bytes ??
      littleEndian(
        new Uint8Array(array.buffer, array.byteOffset, array.byteLength),
        kind.size,
      );
    const begin: number = 8 * Math.ceil(size / 8);
    size = begin + bytes.length;
    admit(size);
    parts.push({ begin, bytes });
    places[pointer] = {
      dtype: packed === null ? kind.dtype : "U8",
      shape: [packed === null ? array.length : bytes.length],
      data_offsets: [begin, size],
    };
    return packed?.reference ?? { $array: type };
  };

  const admit = (bytes: number): void => {
    if (bytes + 8 + 32 <= maximumBytes) return;
    throw new Error(`The archive has more than ${maximumBytes} bytes.`);
  };

  admit(0);
  const stored: string = JSON.stringify(store(document, ""));
  const header: Uint8Array = new TextEncoder().encode(
    JSON.stringify({
      __metadata__: { ...metadata, document: stored },
      ...places,
    }),
  );
  const start: number = 8 + 8 * Math.ceil(header.length / 8);
  admit(start - 8 + size);
  const file: Uint8Array<ArrayBuffer> = new Uint8Array(start + size + 32);
  new DataView(file.buffer).setBigUint64(0, BigInt(start - 8), true);
  file.fill(0x20, 8 + header.length, start);
  file.set(header, 8);
  for (const { begin, bytes } of parts) file.set(bytes, start + begin);
  const sum: Uint8Array = digest(file.subarray(0, start + size));
  if (sum.length !== 32)
    throw new Error(`The digest of an archive has ${sum.length} bytes in place of 32.`);
  file.set(sum, start + size);
  return file;
}

function isPlain(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    prototype === null || Object.getPrototypeOf(prototype) === null
  );
}

interface IPlace {
  readonly dtype: string;
  readonly shape: readonly [number];
  readonly data_offsets: readonly [number, number];
}

interface IPart {
  readonly begin: number;
  readonly bytes: Uint8Array;
}

/** Numeric words in the document grammar that have no JSON literal. */
const SPECIAL_NUMBERS: ReadonlyMap<number, string> = new Map([
  [Infinity, "Infinity"],
  [-Infinity, "-Infinity"],
  [NaN, "NaN"],
]);
