import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayReference } from "./IArrayReference";
import { decodeDirections } from "./decodeDirections";

/** The values of the whole numbers that a form gave. */
export function restoreForm(
  type: string,
  words: Int16Array | Int32Array,
  { steps, directions }: Pick<IArrayReference, "steps" | "directions">,
): ArchiveArray {
  if (directions === true) {
    const values: Float32Array = decodeDirections(words as Int16Array);
    return type === "Float32Array" ? values : new Float64Array(values);
  }
  const values: Float32Array | Float64Array =
    type === "Float32Array"
      ? new Float32Array(words.length)
      : new Float64Array(words.length);
  for (let i: number = 0; i < words.length; ++i) values[i] = words[i]! / steps!;
  return values;
}
