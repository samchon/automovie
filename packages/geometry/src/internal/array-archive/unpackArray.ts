import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayReference } from "./IArrayReference";
import { littleEndian } from "./littleEndian";
import { movePlanes } from "./movePlanes";
import { restoreForm } from "./restoreForm";
import { unfoldDifferences } from "./unfoldDifferences";

/**
 * Give back the typed array that `packArray` packed.
 *
 * @returns `null` where the bytes do not hold the stated number of elements.
 */
export function unpackArray(
  bytes: Uint8Array,
  {
    $array: type,
    count,
    stride = 1,
    ...form
  }: IArrayReference & { readonly count: number },
  inflate: (bytes: Uint8Array, length: number) => Uint8Array,
): ArchiveArray | null {
  const formed: boolean = form.directions === true || form.steps !== undefined;
  const { size, whole, view } = ARCHIVE_ARRAYS.get(
    form.directions === true ? "Int16Array" : formed ? "Int32Array" : type,
  )!;
  const words: number = form.directions === true ? (count / 3) * 2 : count;
  // DEFLATE gives at most 258 bytes for 2 bits, so a count beyond that is no true one.
  if (words * size > 1032 * bytes.length) return null;
  const planes: Uint8Array = inflate(bytes, words * size);
  if (planes.length !== words * size) return null;
  const array: ArchiveArray = view(
    littleEndian(movePlanes(planes, size, stride, "together"), size).buffer,
    0,
    words,
  );
  if (whole) unfoldDifferences(array as Int32Array, size, stride);
  return formed ? restoreForm(type, array as Int32Array, form) : array;
}
