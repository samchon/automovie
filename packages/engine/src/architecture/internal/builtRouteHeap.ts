/*
 * A binary min-heap whose order is total, so the route planner's searches pop
 * the same entry on every run.
 *
 * `before(a, b)` must order every pair of distinct entries the planner pushes:
 * cost first and an explicit node key second. Without the key, two entries of
 * equal cost would leave in whatever order the sift happened to produce, and
 * that order follows insertion order, so a reordered record could change the
 * route. Stale entries are left in place and skipped by the caller on pop,
 * which is the lazy form of the decrease-key Godot's corridor heap performs
 * (`traversable_polys.shift`).
 */
export function builtRouteHeap<T>(
  before: (a: T, b: T) => boolean,
): builtRouteHeap.IHeap<T> {
  const entries: T[] = [];
  return {
    size: (): number => entries.length,
    push: (entry: T): void => {
      entries.push(entry);
      let child: number = entries.length - 1;
      while (child > 0) {
        const parent: number = (child - 1) >> 1;
        if (!before(entries[child]!, entries[parent]!)) break;
        swap(entries, child, parent);
        child = parent;
      }
    },
    pop: (): T => {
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
        if (least === parent) break;
        swap(entries, parent, least);
        parent = least;
      }
      return top;
    },
  };
}

export namespace builtRouteHeap {
  /*
   * The heap's operations. `pop` requires a nonempty heap.
   */
  export interface IHeap<T> {
    size: () => number;
    push: (entry: T) => void;
    pop: () => T;
  }
}

function swap<T>(entries: T[], a: number, b: number): void {
  const held: T = entries[a]!;
  entries[a] = entries[b]!;
  entries[b] = held;
}
