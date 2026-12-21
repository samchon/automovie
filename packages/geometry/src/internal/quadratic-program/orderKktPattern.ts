import type { IDegreeHeap } from "./IDegreeHeap";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { repairDegreeHeap } from "./repairDegreeHeap";

/**
 * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
 *
 * Uses George & Liu's quotient-graph representation (1989, "The Evolution of
 * the Minimum Degree Ordering Algorithm", SIAM Review 31(1):1-19) with element
 * absorption, indistinguishable simplicial mass elimination, and cached
 * two-element external degree counts while computing exact live degrees and
 * breaking ties by original ordinal so the returned elimination permutation is
 * bit-for-bit identical to explicit-clique minimum degree.
 */
export function orderKktPattern(data: IQuadraticData): Int32Array {
  const n: number = data.n;
  const m: number = data.m;
  const size: number = n + m;
  const adj: number[][] = new Array<number[]>(size);
  const elems: number[][] = new Array<number[]>(size);
  const elList: (number[] | null)[] = new Array<number[] | null>(size);
  for (let i: number = 0; i < size; i++) {
    adj[i] = [];
    elems[i] = [];
    elList[i] = null;
  }

  // The last column that joined each row.
  const joined: Int32Array = new Int32Array(m).fill(-1);
  const columns: Int32Array = data.columns;
  const rows: Int32Array = data.rows;
  for (let column: number = 0; column < n; column++) {
    const colAdj: number[] = adj[column]!;
    const end: number = columns[column + 1]!;
    for (let at: number = columns[column]!; at < end; at++) {
      const r: number = rows[at]!;
      if (joined[r] === column) continue;
      joined[r] = column;
      const row: number = n + r;
      colAdj.push(row);
      adj[row]!.push(column);
    }
  }
  const edges: readonly IQuadraticEdge[] | undefined = data.edges;
  let mayHaveDuplicateEdges: boolean = false;
  if (edges !== undefined && edges.length > 0) {
    const edgeCount: number = edges.length;
    for (let i: number = 0; i < edgeCount; i++) {
      const edge: IQuadraticEdge = edges[i]!;
      adj[edge.row]!.push(edge.column);
      adj[edge.column]!.push(edge.row);
    }
    // Check whether any vertex received a repeated off-diagonal Hessian edge.
    const dupMark: Int32Array = new Int32Array(size).fill(-1);
    for (let u: number = 0; u < n && !mayHaveDuplicateEdges; u++) {
      const list: number[] = adj[u]!;
      for (let j: number = 0; j < list.length; j++) {
        const v: number = list[j]!;
        if (v >= n) continue;
        if (dupMark[v] === u) {
          mayHaveDuplicateEdges = true;
          break;
        }
        dupMark[v] = u;
      }
    }
  }

  const heap: number[] = new Array<number>(size);
  const degrees: Int32Array = new Int32Array(size);
  const positions: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; i++) {
    heap[i] = i;
    degrees[i] = adj[i]!.length;
    positions[i] = i;
  }

  const order: Int32Array = new Int32Array(size);
  const eliminated: Uint8Array = new Uint8Array(size);
  const elDead: Uint8Array = new Uint8Array(size);
  const seen: Int32Array = new Int32Array(size);
  const extSeen: Int32Array = new Int32Array(size);
  const elExtStamp: Int32Array = new Int32Array(size);
  const elExtCount: Int32Array = new Int32Array(size);
  const batch: number[] = [];
  let walk: number = 0;
  let extWalk: number = 0;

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
    eliminated[id] = 1;
    order[step] = id;

    // Prune dead direct edges and dead elements on the eliminated pivot.
    const pAdj: number[] = adj[id]!;
    let pAdjCount: number = 0;
    for (let i: number = 0; i < pAdj.length; i++) {
      const u: number = pAdj[i]!;
      if (eliminated[u] === 0) pAdj[pAdjCount++] = u;
    }
    pAdj.length = pAdjCount;

    const pElems: number[] = elems[id]!;
    let pElemCount: number = 0;
    for (let i: number = 0; i < pElems.length; i++) {
      const e: number = pElems[i]!;
      if (elDead[e] === 0) pElems[pElemCount++] = e;
    }
    pElems.length = pElemCount;

    // Isolated vertex: zero neighbors to update.
    if (pAdjCount === 0 && pElemCount === 0) continue;

    // Simplicial mass-elimination fast path: pivot belongs only to one live
    // element `e` and has no extra direct edges, so eliminating it adds zero
    // fill edges. Any other live member of `e` whose exact degree equals
    // `degrees[id]` has zero external neighbors and is indistinguishable from
    // `id`, so all such members immediately follow in ascending ordinal order.
    if (pAdjCount === 0 && pElemCount === 1) {
      const e: number = pElems[0]!;
      pElems.length = 0;
      const minDeg: number = degrees[id]!;
      const list: number[] = elList[e]!;
      batch.length = 0;
      let kept: number = 0;
      for (let i: number = 0; i < list.length; i++) {
        const u: number = list[i]!;
        if (eliminated[u] !== 0) continue;
        if (degrees[u] === minDeg) {
          eliminated[u] = 1;
          adj[u]!.length = 0;
          elems[u]!.length = 0;
          const pos: number = positions[u]!;
          positions[u] = -1;
          const tail: number = heap.pop()!;
          if (pos < heap.length) {
            heap[pos] = tail;
            positions[tail] = pos;
            repairDegreeHeap(queue, pos, true);
          }
          batch.push(u);
        } else {
          list[kept++] = u;
        }
      }
      if (batch.length > 1) batch.sort((a: number, b: number): number => a - b);
      for (let i: number = 0; i < batch.length; i++) {
        order[++step] = batch[i]!;
      }
      const drop: number = 1 + batch.length;
      list.length = kept;
      if (kept === 0) {
        elDead[e] = 1;
        elList[e] = null;
      } else {
        for (let i: number = 0; i < kept; i++) {
          const u: number = list[i]!;
          degrees[u] = degrees[u]! - drop;
          repairDegreeHeap(queue, positions[u]!, true);
        }
      }
      continue;
    }

    // General quotient-graph elimination: absorb adjacent elements into new element `id`.
    walk++;
    const lpMark: number = walk;
    seen[id] = lpMark;
    const lp: number[] = [];
    for (let i: number = 0; i < pAdjCount; i++) {
      const u: number = pAdj[i]!;
      if (seen[u] !== lpMark) {
        seen[u] = lpMark;
        lp.push(u);
      }
    }
    pAdj.length = 0;
    for (let i: number = 0; i < pElemCount; i++) {
      const e: number = pElems[i]!;
      elDead[e] = 1;
      const members: number[] = elList[e]!;
      elList[e] = null;
      for (let j: number = 0; j < members.length; j++) {
        const u: number = members[j]!;
        if (eliminated[u] === 0 && seen[u] !== lpMark) {
          seen[u] = lpMark;
          lp.push(u);
        }
      }
    }
    pElems.length = 0;

    const lpCount: number = lp.length;
    if (lpCount === 0) continue;
    elList[id] = lp;
    const baseDegree: number = lpCount - 1;
    // Cache the external-union count for the most recent 2-element pair (e0, e1)
    // since vertices sharing a 2-element boundary appear consecutively in `lp`.
    let lastPairE0: number = -1;
    let lastPairE1: number = -1;
    let lastPairExt: number = 0;

    for (let i: number = 0; i < lpCount; i++) {
      const u: number = lp[i]!;
      // Prune eliminated vertices and edges already covered by element `id`.
      // Because element absorption removes every member of every attached
      // element from `adj[u]`, `adj[u]` stays disjoint from all live elements
      // in `elems[u]`.
      const uAdj: number[] = adj[u]!;
      let uAdjCount: number = 0;
      for (let j: number = 0; j < uAdj.length; j++) {
        const x: number = uAdj[j]!;
        if (eliminated[x] === 0 && seen[x] !== lpMark) uAdj[uAdjCount++] = x;
      }
      uAdj.length = uAdjCount;

      // Prune absorbed elements and attach the new element `id`.
      const uElems: number[] = elems[u]!;
      let uElemCount: number = 0;
      for (let j: number = 0; j < uElems.length; j++) {
        const e: number = uElems[j]!;
        if (elDead[e] === 0) uElems[uElemCount++] = e;
      }
      uElems.length = uElemCount;
      uElems.push(id);
      uElemCount++;

      let deg: number;
      if (!mayHaveDuplicateEdges && uElemCount === 1) {
        // Disjoint direct edges plus all vertices in `lp \ {u}`.
        deg = baseDegree + uAdjCount;
      } else if (!mayHaveDuplicateEdges && uElemCount === 2) {
        // Boundary vertex shared with one other live element `e2`: `adj[u]` is
        // disjoint from both `lp` and `elList[e2]`, so cache `|elList[e2] \ lp|`.
        const e2: number = uElems[0]!;
        if (elExtStamp[e2] !== lpMark) {
          const members: number[] = elList[e2]!;
          let kept: number = 0;
          let extCount: number = 0;
          for (let j: number = 0; j < members.length; j++) {
            const x: number = members[j]!;
            if (eliminated[x] === 0) {
              members[kept++] = x;
              if (seen[x] !== lpMark) extCount++;
            }
          }
          members.length = kept;
          elExtCount[e2] = extCount;
          elExtStamp[e2] = lpMark;
        }
        deg = baseDegree + uAdjCount + elExtCount[e2]!;
      } else if (
        !mayHaveDuplicateEdges &&
        uElemCount === 3 &&
        uElems[0] === lastPairE0 &&
        uElems[1] === lastPairE1
      ) {
        deg = baseDegree + uAdjCount + lastPairExt;
      } else if (!mayHaveDuplicateEdges) {
        // General exact external union across `uElems[0 .. uElemCount - 2]`,
        // disjoint from `adj[u]`.
        let extCount: number = 0;
        extWalk++;
        const mark: number = extWalk;
        const otherElems: number = uElemCount - 1;
        for (let j: number = 0; j < otherElems; j++) {
          const members: number[] = elList[uElems[j]!]!;
          for (let k: number = 0; k < members.length; k++) {
            const x: number = members[k]!;
            if (
              eliminated[x] === 0 &&
              seen[x] !== lpMark &&
              extSeen[x] !== mark
            ) {
              extSeen[x] = mark;
              extCount++;
            }
          }
        }
        if (uElemCount === 3) {
          lastPairE0 = uElems[0]!;
          lastPairE1 = uElems[1]!;
          lastPairExt = extCount;
        }
        deg = baseDegree + uAdjCount + extCount;
      } else {
        // Fallback when input edges contained duplicate entries.
        deg = baseDegree;
        extWalk++;
        const mark: number = extWalk;
        extSeen[u] = mark;
        for (let j: number = 0; j < uAdjCount; j++) {
          const x: number = uAdj[j]!;
          if (extSeen[x] !== mark) {
            extSeen[x] = mark;
            deg++;
          }
        }
        const otherElems: number = uElemCount - 1;
        for (let j: number = 0; j < otherElems; j++) {
          const members: number[] = elList[uElems[j]!]!;
          for (let k: number = 0; k < members.length; k++) {
            const x: number = members[k]!;
            if (
              eliminated[x] === 0 &&
              seen[x] !== lpMark &&
              extSeen[x] !== mark
            ) {
              extSeen[x] = mark;
              deg++;
            }
          }
        }
      }

      const prev: number = degrees[u]!;
      if (prev !== deg) {
        degrees[u] = deg;
        repairDegreeHeap(queue, positions[u]!, deg < prev);
      }
    }
  }
  return order;
}
