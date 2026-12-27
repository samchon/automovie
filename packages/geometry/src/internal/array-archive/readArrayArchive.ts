import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { ArchiveArray } from "./ArchiveArray";
import type { IOpenArchive } from "./IOpenArchive";
import type { IReadArrayArchiveProps } from "./IReadArrayArchiveProps";
import { littleEndian } from "./littleEndian";
import { openArrayArchive } from "./openArrayArchive";
import { unpackArray } from "./unpackArray";

/**
 * Read a file of `writeArrayArchive`: the same document, with every array equal in
 * value and type. The arrays are the reader's own.
 *
 * @throws {Error} For a damaged file, other metadata than expected, more bytes of
 *   arrays than allowed, or a packed array without `inflate`.
 */
export function readArrayArchive({
  maximumArrayBytes,
  inflate,
  ...file
}: IReadArrayArchiveProps): IOpenArchive {
  let left: number = maximumArrayBytes;
  return openArrayArchive(file, (
    { pointer, reference, length, bytes },
  ): ArchiveArray => {
    const { size, view } = ARCHIVE_ARRAYS.get(reference.$array)!;
    left -= length * size;
    if (!(left >= 0))
      throw new Error(
        `The arrays of the archive take more than ${maximumArrayBytes} bytes.`,
      );
    if (reference.count === undefined)
      // `slice` of a `Buffer` shares its bytes, and this copies those of any array.
      return view(littleEndian(new Uint8Array(bytes), size).buffer, 0, length);
    if (inflate === undefined)
      throw new Error(`The array at "${pointer}" is packed, and no inflate is given.`);
    const array: ArchiveArray | null = unpackArray(
      bytes,
      { ...reference, count: length },
      inflate,
    );
    if (array === null)
      throw new Error(
        `The archive is damaged: the array at "${pointer}" does not unpack to its length.`,
      );
    return array;
  });
}
