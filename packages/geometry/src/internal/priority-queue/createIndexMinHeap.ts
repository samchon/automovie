import type { IIndexMinHeap } from "./IIndexMinHeap";

/**
 * Create a binary min-heap of indices ordered by a numeric key, then by index.
 *
 * Keys and indices stay in two number arrays, so no entry object is made. Use
 * `createBinaryMinHeap` for entries that are objects or need another order.
 *
 * @param slots Optional zeroed storage indexed by node. With it an index
 * has only one live key, and a smaller offer lowers that key in place.
 * Slots are one-based so that zero means absent.
 */
export function createIndexMinHeap(slots?: Uint32Array): IIndexMinHeap {
  const keys: number[] = [];
  const indices: number[] = [];
  return {
    size: (): number => keys.length,
    key: (): number => keys[0]!,
    push: (key: number, index: number): void => {
      const slot = slots?.[index] ?? 0;
      let at = slot ? slot - 1 : keys.length;
      if (slot && keys[at]! <= key) return;
      while (at > 0) {
        const parent: number = (at - 1) >> 1;
        const above: number = keys[parent]!;
        if (above < key || (above === key && indices[parent]! <= index)) break;
        keys[at] = above;
        indices[at] = indices[parent]!;
        if (slots) slots[indices[at]!] = at + 1;
        at = parent;
      }
      keys[at] = key;
      indices[at] = index;
      if (slots) slots[index] = at + 1;
    },
    pop: (): number => {
      const least: number = indices[0]!;
      if (slots) slots[least] = 0;
      const key: number = keys.pop()!;
      const index: number = indices.pop()!;
      const size: number = keys.length;
      if (size === 0) return least;
      let at: number = 0;
      for (;;) {
        let child: number = 2 * at + 1;
        if (child >= size) break;
        if (
          child + 1 < size &&
          (keys[child + 1]! < keys[child]! ||
            (keys[child + 1] === keys[child] &&
              indices[child + 1]! < indices[child]!))
        )
          ++child;
        if (
          key < keys[child]! ||
          (key === keys[child]! && index <= indices[child]!)
        )
          break;
        keys[at] = keys[child]!;
        indices[at] = indices[child]!;
        if (slots) slots[indices[at]!] = at + 1;
        at = child;
      }
      keys[at] = key;
      indices[at] = index;
      if (slots) slots[index] = at + 1;
      return least;
    },
  };
}
