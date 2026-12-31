import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IStore } from "./IStore";

/** Say in one text what a plain answer is, with its warnings and errors. */
export function digestAnswer(store: IStore, answer: IAnswer, frozen = false): string {
  const trial = store.activeTrial;
  const repeats = frozen ? repeatedObjects(answer, trial) : undefined;
  // Eviction and revalidation need one digest. Reuse prepared input bytes
  // without making an extra retained copy of each newly seen child.
  const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(
    repeats?.length ? [answer, repeats] : answer, undefined,
    { get: (item) => store.kept.get(item)?.prepared ?? store.partDigests.get(item) },
    trial,
  );
  const release = trial?.hold(bytes.buffer);
  try {
    trial?.debit("operations", bytes.length);
    trial?.debit("traversed", bytes.length);
    return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  } finally {
    release?.();
  }
}

/**
 * Plain content alone does not say which of two equal children are one.
 * Count only object occurrences in a fixed walk, visiting each object's
 * children once. A pair gives the occurrence and its first occurrence.
 * A first occurrence of -1 marks a record without an inherited prototype.
 */
function repeatedObjects(answer: IAnswer, trial: IStore["activeTrial"]): readonly number[] {
  const first = new Map<object, number>();
  const pairs: number[] = [];
  let next: number = 0;
  const pending: Iterator<unknown>[] = [];
  visit(answer);
  while (pending.length) {
    const step = pending[pending.length - 1]!.next();
    if (step.done) pending.pop();
    else visit(step.value);
  }
  return pairs;

  function visit(value: unknown): void {
    trial?.debit("operations");
    trial?.debit("traversed", 8);
    if (value === null || typeof value !== "object") return;
    const index: number = next++;
    const old: number | undefined = first.get(value);
    if (old !== undefined) {
      pairs.push(index, old);
      return;
    }
    first.set(value, index);
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return;
    if (!Array.isArray(value) && !(value instanceof Map) && Object.getPrototypeOf(value) === null)
      pairs.push(index, -1);
    pending.push(children(value));
  }
}

/** Keep the original preorder without recursion or a second copy of a wide list. */
function* children(value: object): Generator<unknown> {
  if (Array.isArray(value)) {
    for (let i: number = 0; i < value.length; ++i) yield value[i];
  } else if (value instanceof Map) {
    for (const [key, part] of value) {
      yield key;
      yield part;
    }
  } else {
    const record = value as Readonly<Record<string, unknown>>;
    for (const name of Object.keys(record).sort((a, b) => a < b ? -1 : a > b ? 1 : 0))
      yield record[name];
  }
}
