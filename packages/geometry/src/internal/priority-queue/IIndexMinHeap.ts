/** A minimum-first queue of numeric keys, each carrying an index. */
export interface IIndexMinHeap {
  /** Number of entries still to read. */
  size: () => number;

  /** Insert one index under its key. */
  push: (key: number, index: number) => void;

  /** The least entry's key; the queue must not be empty. */
  key: () => number;

  /** Remove the least entry from a nonempty queue and return its index. */
  pop: () => number;
}
