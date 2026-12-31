import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IStore } from "./IStore";
import { bufferByteLength } from "./inputs/bufferByteLength";
import { readView } from "./inputs/readView";
import { isMutable } from "./isMutable";
import { setOwnProperty } from "./setOwnProperty";

/**
 * Copy a public answer and reserve each binary allocation on first use.
 * A frozen query can lend branches that lead to no mutable data.
 *
 * @param spine Objects leading to mutable data, or null for a complete copy.
 */
export function lendAnswer(
  answer: IAnswer,
  spine: ReadonlySet<object> | null,
  trial?: IStore["activeTrial"],
): IAnswer {
  if (spine && !spine.has(answer)) return answer;
  const releases: (() => void)[] | undefined = trial ? [] : undefined;
  // One object that stands at two places of the answer stays one in the copy.
  const lent: Map<object, unknown> = new Map();
  function lend(item: unknown): unknown {
    trial?.debit("operations");
    trial?.debit("traversed", 8);
    if (item === null || typeof item !== "object") return item;
    const plain: boolean = Array.isArray(item) || !isMutable(item);
    if (plain && spine && !spine.has(item)) return item;
    const known: unknown = lent.get(item);
    if (known !== undefined) return known;
    if (item instanceof Map) {
      const entries: Map<unknown, unknown> = new Map();
      lent.set(item, entries);
      for (const [key, value] of item) entries.set(lend(key), lend(value));
      return entries;
    }
    let copy: unknown;
    if (!plain) {
      // The handout copies distinct views separately, but repeats of a
      // view share the copy registered in lent.
      if (trial && releases) {
        const buffer = ArrayBuffer.isView(item) ? readView(item).buffer : item;
        const bytes = bufferByteLength(buffer, "ordinary") ?? 0;
        trial.debit("operations", bytes);
        trial.debit("traversed", bytes);
        trial.checkpoint?.("copying an answer", bytes);
        releases.push(trial.reserve(bytes));
      }
      copy = AutoMovieGeometryPlainContentOperations.copyPlainContent(item);
    } else if (Array.isArray(item)) {
      const list = new Array<unknown>(item.length);
      for (let i = 0; i < list.length; ++i) {
        if (i in item) list[i] = lend(item[i]);
        else trial?.debit("operations");
      }
      copy = list;
    } else {
      const fields: Record<string, unknown> = {};
      for (const name of Object.keys(item))
        setOwnProperty(fields, name, lend((item as Readonly<Record<string, unknown>>)[name]));
      copy = fields;
    }
    // Ordinary copies use plain records, as in copyPlainContent.
    if (spine && plain && Object.getPrototypeOf(item) === null)
      Object.setPrototypeOf(copy, null);
    lent.set(item, copy);
    return copy;
  }
  try {
    return lend(answer) as IAnswer;
  } finally {
    if (releases) for (const release of releases) release();
  }
}
