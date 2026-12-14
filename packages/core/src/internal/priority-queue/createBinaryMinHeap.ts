import type { IBinaryMinHeap } from "./IBinaryMinHeap";
import { popBinaryMinHeap } from "./popBinaryMinHeap";
import { pushBinaryMinHeap } from "./pushBinaryMinHeap";

/** Create a binary min-heap ordered by the strict order `before`. */
export function createBinaryMinHeap<T>(
  before: (a: T, b: T) => boolean,
): IBinaryMinHeap<T> {
  const entries: T[] = [];
  return {
    size: (): number => entries.length,
    push: (entry: T): void => pushBinaryMinHeap(entries, entry, before),
    pop: (): T => popBinaryMinHeap(entries, before),
  };
}
