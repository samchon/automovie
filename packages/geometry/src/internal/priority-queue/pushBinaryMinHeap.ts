/** Insert into a caller-owned array that already satisfies the heap order. */
export function pushBinaryMinHeap<T>(
  entries: T[],
  entry: T,
  before: (a: T, b: T) => boolean,
): void {
  entries.push(entry);
  let child: number = entries.length - 1;
  while (child > 0) {
    const parent: number = (child - 1) >> 1;
    if (!before(entries[child]!, entries[parent]!)) break;
    const held: T = entries[child]!;
    entries[child] = entries[parent]!;
    entries[parent] = held;
    child = parent;
  }
}
