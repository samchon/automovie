import { ARCHIVE_ARRAYS } from "./ARCHIVE_ARRAYS";
import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayForm } from "./IArrayForm";
import type { IArrayReference } from "./IArrayReference";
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
  const planes: Uint8Array = formed?.planes ??
    (whole
      ? foldDifferences(
          array as ArrayLike<number>,
          size as 1 | 2 | 4,
          stride,
        )!
      : movePlanes(
          littleEndian(
            new Uint8Array(array.buffer, array.byteOffset, array.byteLength),
            size,
          ),
          size,
          stride,
          "apart",
        ));
  const bytes: Uint8Array = deflate(planes);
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

/** Use a form only where every value returns from it. */
function formOf(
  type: string,
  array: ArchiveArray,
  { stride = 1, steps, directions }: IArrayForm,
): IFormed | null {
  if (type !== "Float32Array" && type !== "Float64Array") return null;
  const values = array as Float32Array | Float64Array;
  if (directions === true && values.length % 3 === 0) {
    const words: Int16Array = encodeDirections(values);
    const stated = { directions: true } as const;
    const restored: ArchiveArray = restoreForm(type, words, stated);
    for (let i: number = 0; i < values.length; ++i)
      if (!Object.is(restored[i], values[i])) return null;
    return { planes: foldDifferences(words, 2, 2)!, stride: 2, stated };
  }
  if (steps !== undefined && steps > 0 && steps < Infinity) {
    const planes: Uint8Array | null =
      foldDifferences(values, 4, stride, steps, type === "Float32Array");
    if (planes !== null) return { planes, stride, stated: { steps } };
  }
  return null;
}

interface IFormed {
  readonly planes: Uint8Array;
  readonly stride: number;
  readonly stated: Pick<IArrayReference, "steps" | "directions">;
}

interface IPackedArray {
  readonly bytes: Uint8Array;
  readonly reference: IArrayReference;
}
