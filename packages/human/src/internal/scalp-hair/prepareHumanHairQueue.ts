/** Items that leave in the order of `before`, whenever they came. */
export function prepareHumanHairQueue<Item>(
  before: (a: Item, b: Item) => boolean,
): { readonly push: (item: Item) => void; readonly pop: () => Item | undefined } {
  const heap: Item[] = [];
  const swap = (a: number, b: number): void => {
    [heap[a], heap[b]] = [heap[b]!, heap[a]!];
  };
  return {
    push(item: Item): void {
      let at: number = heap.push(item) - 1;
      while (at > 0 && before(heap[at]!, heap[(at - 1) >> 1]!)) {
        swap(at, (at - 1) >> 1);
        at = (at - 1) >> 1;
      }
    },
    pop(): Item | undefined {
      if (heap.length === 0) return undefined;
      swap(0, heap.length - 1);
      const item: Item = heap.pop()!;
      for (let at: number = 0; ;) {
        const left: number = 2 * at + 1;
        if (left >= heap.length) return item;
        const first: number = left + 1 < heap.length && before(heap[left + 1]!, heap[left]!) ? left + 1 : left;
        if (!before(heap[first]!, heap[at]!)) return item;
        swap(first, at);
        at = first;
      }
    },
  };
}
