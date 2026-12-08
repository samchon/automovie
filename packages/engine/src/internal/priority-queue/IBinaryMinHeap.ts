/** A minimum-first queue whose caller gives entries a strict order. */
export interface IBinaryMinHeap<T> {
  /** Number of entries still to read. */
  size: () => number;

  /** Insert one entry in the queue. */
  push: (entry: T) => void;

  /** Remove the least entry from a nonempty queue. */
  pop: () => T;
}
