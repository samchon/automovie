import type { ArchiveArray } from "./ArchiveArray";

/** Every type of array that an archive holds, by the name of the type. */
export const ARCHIVE_ARRAYS: ReadonlyMap<string, IArchiveArrayType> = new Map<
  string,
  IArchiveArrayType
>([
  [
    "Int8Array",
    {
      dtype: "I8",
      size: 1,
      whole: true,
      view: (buffer, offset, count) => new Int8Array(buffer, offset, count),
    },
  ],
  [
    "Uint8Array",
    {
      dtype: "U8",
      size: 1,
      whole: true,
      view: (buffer, offset, count) => new Uint8Array(buffer, offset, count),
    },
  ],
  [
    // It stops at its ends where a difference has to go round.
    "Uint8ClampedArray",
    {
      dtype: "U8",
      size: 1,
      whole: false,
      view: (buffer, offset, count) =>
        new Uint8ClampedArray(buffer, offset, count),
    },
  ],
  [
    "Int16Array",
    {
      dtype: "I16",
      size: 2,
      whole: true,
      view: (buffer, offset, count) => new Int16Array(buffer, offset, count),
    },
  ],
  [
    "Uint16Array",
    {
      dtype: "U16",
      size: 2,
      whole: true,
      view: (buffer, offset, count) => new Uint16Array(buffer, offset, count),
    },
  ],
  [
    "Int32Array",
    {
      dtype: "I32",
      size: 4,
      whole: true,
      view: (buffer, offset, count) => new Int32Array(buffer, offset, count),
    },
  ],
  [
    "Uint32Array",
    {
      dtype: "U32",
      size: 4,
      whole: true,
      view: (buffer, offset, count) => new Uint32Array(buffer, offset, count),
    },
  ],
  [
    "Float32Array",
    {
      dtype: "F32",
      size: 4,
      whole: false,
      view: (buffer, offset, count) => new Float32Array(buffer, offset, count),
    },
  ],
  [
    "Float64Array",
    {
      dtype: "F64",
      size: 8,
      whole: false,
      view: (buffer, offset, count) => new Float64Array(buffer, offset, count),
    },
  ],
  [
    "BigInt64Array",
    {
      dtype: "I64",
      size: 8,
      whole: false,
      view: (buffer, offset, count) => new BigInt64Array(buffer, offset, count),
    },
  ],
  [
    "BigUint64Array",
    {
      dtype: "U64",
      size: 8,
      whole: false,
      view: (buffer, offset, count) =>
        new BigUint64Array(buffer, offset, count),
    },
  ],
]);

interface IArchiveArrayType {
  /** Its name in the file. */
  readonly dtype: string;

  /** Bytes of one element. */
  readonly size: 1 | 2 | 4 | 8;

  /** Whether its elements are whole numbers of at most 32 bits that go round. */
  readonly whole: boolean;

  /** The elements that stand in a buffer. */
  readonly view: (
    buffer: ArrayBuffer,
    offset: number,
    count: number,
  ) => ArchiveArray;
}
