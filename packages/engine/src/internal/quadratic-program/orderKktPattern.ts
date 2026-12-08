import type { IDegreeHeap } from "./IDegreeHeap";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { repairDegreeHeap } from "./repairDegreeHeap";

/**
 * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
 * An indexed heap chooses degree then original ordinal; eliminating a vertex
 * joins its remaining neighbors and releases its adjacency. This records fill
 * without allocating a dense N-by-N matrix. Dense fill is still possible for
 * intrinsically dense graphs; the factor's actual nonzeros own that cost.
 */
export function orderKktPattern(data: IQuadraticData): Int32Array {
  const n: number = data.n;
  const m: number = data.m;
  const size: number = n + m;
  const graph: number[][] = new Array<number[]>(size);
  for (let i: number = 0; i < size; i++) graph[i] = [];
  // The last column that joined each row.
  const joined: Int32Array = new Int32Array(m).fill(-1);
  const columns: Int32Array = data.columns;
  const rows: Int32Array = data.rows;
  for (let column: number = 0; column < n; column++) {
    const colAdj: number[] = graph[column]!;
    const end: number = columns[column + 1]!;
    for (let at: number = columns[column]!; at < end; at++) {
      const r: number = rows[at]!;
      if (joined[r] === column) continue;
      joined[r] = column;
      const row: number = n + r;
      colAdj.push(row);
      graph[row]!.push(column);
    }
  }
  const edges: readonly IQuadraticEdge[] | undefined = data.edges;
  if (edges !== undefined) {
    for (let i: number = 0; i < edges.length; i++) {
      const edge: IQuadraticEdge = edges[i]!;
      graph[edge.row]!.push(edge.column);
      graph[edge.column]!.push(edge.row);
    }
  }
  const heap: number[] = new Array<number>(size);
  const degrees: Int32Array = new Int32Array(size);
  const positions: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; i++) {
    heap[i] = i;
    degrees[i] = graph[i]!.length;
    positions[i] = i;
  }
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
    const neighborCount: number = neighbors.length;
    graph[id] = [];
    for (let i: number = 0; i < neighborCount; i++) {
      const neighbor: number = neighbors[i]!;
      const adjacent: number[] = graph[neighbor]!;
      const adjLen: number = adjacent.length;
      walk++;
      let kept: number = 0;
      for (let j: number = 0; j < adjLen; j++) {
        const other: number = adjacent[j]!;
        if (other !== id) {
          adjacent[kept++] = other;
          beside[other] = walk;
        }
      }
      adjacent.length = kept;
      for (let j: number = 0; j < neighborCount; j++) {
        const other: number = neighbors[j]!;
        if (other !== neighbor && beside[other] !== walk) adjacent.push(other);
      }
    }
    for (let i: number = 0; i < neighborCount; i++) {
      const neighbor: number = neighbors[i]!;
      const degree: number = graph[neighbor]!.length;
      if (degrees[neighbor] === degree) continue;
      degrees[neighbor] = degree;
      repairDegreeHeap(queue, positions[neighbor]!, true);
    }
  }
  return order;
}
