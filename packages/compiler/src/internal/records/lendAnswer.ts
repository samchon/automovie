import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";

/**
 * Give a frozen answer to somebody outside, who can write into its arrays. Only what is
 * mutable and the objects that lead to it are copied. Every other part is lent as it is
 * kept.
 *
 * @param spine The objects of the answer that lead to a typed array, a buffer or a map.
 */
export function lendAnswer(
  answer: IAnswer,
  spine: ReadonlySet<object>,
): IAnswer {
  // One object that stands at two places of the answer stays one in the copy.
  const lent: Map<object, unknown> = new Map();
  function lend(item: unknown): unknown {
    if (item === null || typeof item !== "object") return item;
    const plain: boolean = Array.isArray(item) || !isMutable(item);
    if (plain && !spine.has(item)) return item;
    const known: unknown = lent.get(item);
    if (known !== undefined) return known;
    if (item instanceof Map) {
      const entries: Map<unknown, unknown> = new Map();
      lent.set(item, entries);
      for (const [key, value] of item) entries.set(lend(key), lend(value));
      return entries;
    }
    const copy: unknown = !plain
      ? Plain.copyPlainContent(item)
      : Array.isArray(item)
        ? item.map(lend)
        : Object.fromEntries(
            Object.entries(item).map(([name, part]) => [name, lend(part)]),
          );
    if (plain && Object.getPrototypeOf(item) === null)
      Object.setPrototypeOf(copy, null);
    lent.set(item, copy);
    return copy;
  }
  return lend(answer) as IAnswer;
}

function isMutable(item: object): boolean {
  return ArrayBuffer.isView(item) ||
    item instanceof ArrayBuffer ||
    item instanceof Map;
}
