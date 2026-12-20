/** Remove the least entry and restore order in a nonempty heap array. */
export function popBinaryMinHeap<T>(
  entries: T[],
  before: (a: T, b: T) => boolean,
): T {
  const top: T = entries[0]!;
  const last: T = entries.pop()!;
  if (entries.length === 0) return top;
  entries[0] = last;
  let parent: number = 0;
  for (;;) {
    const left: number = 2 * parent + 1;
    const right: number = left + 1;
    let least: number = parent;
    if (left < entries.length && before(entries[left]!, entries[least]!))
      least = left;
    if (right < entries.length && before(entries[right]!, entries[least]!))
      least = right;
    if (least === parent) return top;
    const held: T = entries[parent]!;
    entries[parent] = entries[least]!;
    entries[least] = held;
    parent = least;
  }
}
