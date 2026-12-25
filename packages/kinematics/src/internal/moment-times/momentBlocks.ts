import type { IMomentBlock } from "./IMomentBlock";
import type { IMomentEdge } from "./IMomentEdge";

/**
 * The blocks of a network, each behind the one that it hangs on.
 *
 * Two blocks share one set at most. A ring passes each set once, so it lies in one
 * block, and each block is solved alone.
 *
 * @reference NetworkX networkx-3.4.2, networkx/algorithms/components/biconnected.py:339-396, `_biconnected_dfs`, after J. Hopcroft and R. Tarjan, Communications of the ACM 16, 1973, 372-378: the edges that are open when no way leads back above a set are one block. Departure: parallel edges stay apart, and the blocks come in the order from the first set outward.
 */
export function momentBlocks(
  count: number,
  edges: readonly IMomentEdge[],
): readonly IMomentBlock[] {
  const near: number[][] = Array.from({ length: count }, (): number[] => []);
  edges.forEach(({ from, to }: IMomentEdge, index: number): void => {
    near[from].push(index);
    near[to].push(index);
  });
  const order: Int32Array = new Int32Array(count).fill(-1);
  const low: Int32Array = new Int32Array(count);
  const place: Int32Array = new Int32Array(count);
  const read: Uint8Array = new Uint8Array(edges.length);
  const open: number[] = [];
  const blocks: IMomentBlock[] = [];
  let next: number = 0;
  for (let start: number = 0; start < count; ++start) {
    if (order[start] !== -1) continue;
    order[start] = next;
    low[start] = next++;
    const way: number[] = [start];
    const entries: number[] = [-1];
    while (way.length > 0) {
      const at: number = way[way.length - 1];
      if (place[at] < near[at].length) {
        const index: number = near[at][place[at]++];
        if (read[index] === 1) continue;
        read[index] = 1;
        open.push(index);
        const other: number = edges[index].from === at
          ? edges[index].to
          : edges[index].from;
        if (order[other] === -1) {
          order[other] = next;
          low[other] = next++;
          way.push(other);
          entries.push(index);
        } else low[at] = Math.min(low[at], order[other]);
        continue;
      }
      way.pop();
      const entry: number = entries.pop() as number;
      if (way.length === 0) continue;
      const root: number = way[way.length - 1];
      low[root] = Math.min(low[root], low[at]);
      if (low[at] >= order[root])
        blocks.push({ edges: open.splice(open.lastIndexOf(entry)), root });
    }
  }
  return blocks.reverse();
}
