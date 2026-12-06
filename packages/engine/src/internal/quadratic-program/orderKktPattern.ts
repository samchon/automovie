import type { IDegreeHeap } from "./IDegreeHeap";
import type { IQuadraticData } from "./IQuadraticData";
import { repairDegreeHeap } from "./repairDegreeHeap";

/**
 * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
 * An indexed heap chooses degree then original ordinal; eliminating a vertex
 * joins its remaining neighbors and releases its adjacency. This records fill
 * without allocating a dense N-by-N matrix. Dense fill is still possible for
 * intrinsically dense graphs; the factor's actual nonzeros own that cost.
 */
export function orderKktPattern(data: IQuadraticData): Int32Array {
  const size: number = data.n + data.m;
  const graph: number[][] = Array.from({ length: size }, (): number[] => []);
  // The last column that joined each row.
  const joined: Int32Array = new Int32Array(data.m).fill(-1);
  for (let column: number = 0; column < data.n; column++)
    for (
      let at: number = data.columns[column]!;
      at < data.columns[column + 1]!;
      at++
    ) {
      if (joined[data.rows[at]!] === column) continue;
      joined[data.rows[at]!] = column;
      const row: number = data.n + data.rows[at]!;
      graph[column]!.push(row);
      graph[row]!.push(column);
    }
  for (const edge of data.edges ?? []) {
    graph[edge.row]!.push(edge.column);
    graph[edge.column]!.push(edge.row);
  }
  const heap: number[] = Array.from(
    { length: size },
    (_: unknown, i: number): number => i,
  );
  const degrees: Int32Array = Int32Array.from(
    graph,
    (neighbors: readonly number[]): number => neighbors.length,
  );
  const positions: Int32Array = Int32Array.from(heap);
  const order: Int32Array = new Int32Array(size);
  // The neighbor walk a vertex was last found in.
  const beside: Int32Array = new Int32Array(size);
  let walk: number = 0;

  const queue: IDegreeHeap = { heap, degrees, positions };
  for (let at: number = (size >>> 1) - 1; at >= 0; at--)
    repairDegreeHeap(queue, at, false);
  for (let step: number = 0; step < size; step++) {
    const id: number = heap[0]!;
    const last: number = heap.pop()!;
    if (heap.length !== 0) {
      heap[0] = last;
      positions[last] = 0;
      repairDegreeHeap(queue, 0, false);
    }
    positions[id] = -1;
    order[step] = id;
    const neighbors: number[] = graph[id]!;
    graph[id] = [];
    for (const neighbor of neighbors) {
      const adjacent: number[] = graph[neighbor]!;
      walk++;
      let kept: number = 0;
      for (const other of adjacent)
        if (other !== id) {
          adjacent[kept++] = other;
          beside[other] = walk;
        }
      adjacent.length = kept;
      for (const other of neighbors)
        if (other !== neighbor && beside[other] !== walk)
          adjacent.push(other);
    }
    for (const neighbor of neighbors) {
      const degree: number = graph[neighbor]!.length;
      if (degrees[neighbor] === degree) continue;
      degrees[neighbor] = degree;
      repairDegreeHeap(queue, positions[neighbor]!, true);
    }
  }
  return order;
}
