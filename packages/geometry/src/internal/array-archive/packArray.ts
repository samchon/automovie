import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayForm } from "./IArrayForm";
import type { IArrayReference } from "./IArrayReference";
import { countSteps } from "./countSteps";
import { encodeDirections } from "./encodeDirections";
import { foldDifferences } from "./foldDifferences";
import { littleEndian } from "./littleEndian";
import { movePlanes } from "./movePlanes";
import { restoreForm } from "./restoreForm";

/**
 * Pack a typed array into fewer bytes from which every bit returns.
 *
 * Whole numbers, and those that the form gives, are replaced by their differences,
 * the bytes of equal place come together, and DEFLATE shortens the runs. A number
 * that is not of the stated form lets the whole array be packed as it is.
 *
 * @returns `null` where the packed bytes are not fewer.
 */
export function packArray(
  type: string,
  array: ArchiveArray,
  form: IArrayForm,
  deflate: (bytes: Uint8Array) => Uint8Array,
): IPackedArray | null {
  // Below this size the reference and the padding take what the runs save.
  if (array.byteLength < 1024) return null;
  const { size, whole } = ARCHIVE_ARRAYS.get(type)!;
  const formed: IFormed | null = formOf(type, array, form);
  const stride: number = formed?.stride ?? form.stride ?? 1;
  const words: ArchiveArray = formed?.words ?? array;
  const folded: ArchiveArray =
    formed !== null || whole
      ? foldDifferences(
          words as unknown as ArrayLike<number>,
          words.BYTES_PER_ELEMENT as 1 | 2 | 4,
          stride,
        )
      : words;
  const width: number = formed === null ? size : words.BYTES_PER_ELEMENT;
  const bytes: Uint8Array = deflate(
    movePlanes(
      littleEndian(
        new Uint8Array(folded.buffer, folded.byteOffset, folded.byteLength),
        width,
      ),
      width,
      stride,
      "apart",
    ),
  );
  if (bytes.length >= array.byteLength) return null;
  return {
    bytes,
    reference: {
      $array: type,
      count: array.length,
      ...(stride !== 1 && { stride }),
      ...formed?.stated,
    },
  };
}

/** The whole numbers that the form gives, where every value returns from them. */
function formOf(
  type: string,
  array: ArchiveArray,
  { stride = 1, steps, directions }: IArrayForm,
): IFormed | null {
  if (type !== "Float32Array" && type !== "Float64Array") return null;
  const values = array as Float32Array | Float64Array;
  const formed: IFormed | null =
    directions === true && values.length % 3 === 0
      ? {
          words: encodeDirections(values),
          stride: 2,
          stated: { directions: true },
        }
      : steps !== undefined && steps > 0 && steps < Infinity
        ? { words: countSteps(values, steps), stride, stated: { steps } }
        : null;
  if (formed === null) return null;
  const restored = restoreForm(
    type,
    formed.words,
    formed.stated,
  ) as ArrayLike<number>;
  for (let i: number = 0; i < values.length; ++i)
    if (!Object.is(restored[i], values[i])) return null;
  return formed;
}

interface IFormed {
  readonly words: Int16Array | Int32Array;
  readonly stride: number;
  readonly stated: Pick<IArrayReference, "steps" | "directions">;
}

interface IPackedArray {
  readonly bytes: Uint8Array;
  readonly reference: IArrayReference;
}
