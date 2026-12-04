import type { IBinaryMinHeap } from "./IBinaryMinHeap";
import { popBinaryMinHeap } from "./popBinaryMinHeap";
import { pushBinaryMinHeap } from "./pushBinaryMinHeap";

/**
 * Create a queue ordered by caller-owned priorities and tie keys. A caller can
 * skip stale entries on pop when it has already discovered a better route.
 */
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
