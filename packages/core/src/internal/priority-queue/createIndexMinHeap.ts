import type { IIndexMinHeap } from "./IIndexMinHeap";

/**
 * Create a binary min-heap of indices ordered by a numeric key, then by index.
 *
 * Keys and indices stay in two number arrays, so no entry object is made. Use
 * `createBinaryMinHeap` for entries that are objects or need another order.
 */
export function createIndexMinHeap(): IIndexMinHeap {
  const keys: number[] = [];
  const indices: number[] = [];
  return {
    size: (): number => keys.length,
    key: (): number => keys[0]!,
    push: (key: number, index: number): void => {
      let at: number = keys.length;
      keys.push(key);
      indices.push(index);
      while (at > 0) {
        const parent: number = (at - 1) >> 1;
        const above: number = keys[parent]!;
        if (above < key || (above === key && indices[parent]! <= index)) break;
        keys[at] = above;
        indices[at] = indices[parent]!;
        at = parent;
      }
      keys[at] = key;
      indices[at] = index;
    },
    pop: (): number => {
      const least: number = indices[0]!;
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
            (keys[child + 1]! === keys[child]! &&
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
        at = child;
      }
      keys[at] = key;
      indices[at] = index;
      return least;
    },
  };
}
