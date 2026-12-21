import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";

const PAIR_CACHE_MASK: number = 63;

/**
 * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
 *
 * Uses George & Liu's quotient-graph representation (1989, "The Evolution of
 * the Minimum Degree Ordering Algorithm", SIAM Review 31(1):1-19) with element
 * absorption, indistinguishable simplicial mass elimination, cached external
 * degree counts, and an inlined flat `Int32Array` binary heap while computing
 * exact live degrees and breaking ties by original ordinal so the returned
 * elimination permutation is bit-for-bit identical to explicit-clique minimum
 * degree.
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

  const heap: Int32Array = new Int32Array(size);
  const degrees: Int32Array = new Int32Array(size);
  const positions: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; i++) {
    heap[i] = i;
    degrees[i] = adj[i]!.length;
    positions[i] = i;
  }
  let heapLen: number = size;

  /** Restore min-heap order at `start`, rising only when `rise` is true. */
  function repairHeap(start: number, rise: boolean): void {
    let at: number = start;
    const id: number = heap[at]!;
    const degId: number = degrees[id]!;
    if (rise) {
      while (at > 0) {
        const parent: number = (at - 1) >>> 1;
        const pid: number = heap[parent]!;
        const pdeg: number = degrees[pid]!;
        if (pdeg < degId || (pdeg === degId && pid < id)) break;
        heap[at] = pid;
        positions[pid] = at;
        at = parent;
      }
    }
    while (true) {
      let child: number = (at << 1) + 1;
      if (child >= heapLen) break;
      let cid: number = heap[child]!;
      let cdeg: number = degrees[cid]!;
      const right: number = child + 1;
      if (right < heapLen) {
        const rid: number = heap[right]!;
        const rdeg: number = degrees[rid]!;
        if (rdeg < cdeg || (rdeg === cdeg && rid < cid)) {
          child = right;
          cid = rid;
          cdeg = rdeg;
        }
      }
      if (degId < cdeg || (degId === cdeg && id < cid)) break;
      heap[at] = cid;
      positions[cid] = at;
      at = child;
    }
    heap[at] = id;
    positions[id] = at;
  }

  const order: Int32Array = new Int32Array(size);
  const eliminated: Uint8Array = new Uint8Array(size);
  const elDead: Uint8Array = new Uint8Array(size);
  const seen: Int32Array = new Int32Array(size);
  const extSeen: Int32Array = new Int32Array(size);
  const elExtStamp: Int32Array = new Int32Array(size);
  const elExtCount: Int32Array = new Int32Array(size);
  const pairE0: Int32Array = new Int32Array(PAIR_CACHE_MASK + 1);
  const pairE1: Int32Array = new Int32Array(PAIR_CACHE_MASK + 1);
  const pairStamp: Int32Array = new Int32Array(PAIR_CACHE_MASK + 1);
  const pairExt: Int32Array = new Int32Array(PAIR_CACHE_MASK + 1);
  const batch: number[] = [];
  let walk: number = 0;
  let extWalk: number = 0;

  for (let at: number = (size >>> 1) - 1; at >= 0; at--)
    repairHeap(at, false);

  for (let step: number = 0; step < size; step++) {
    const id: number = heap[0]!;
    heapLen--;
    if (heapLen !== 0) {
      const last: number = heap[heapLen]!;
      heap[0] = last;
      positions[last] = 0;
      repairHeap(0, false);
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
          heapLen--;
          if (pos < heapLen) {
            const tail: number = heap[heapLen]!;
            heap[pos] = tail;
            positions[tail] = pos;
            repairHeap(pos, true);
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
          repairHeap(positions[u]!, true);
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
      } else if (!mayHaveDuplicateEdges) {
        if (uElemCount === 3) {
          const e0: number = uElems[0]!;
          const e1: number = uElems[1]!;
          const slot: number = ((e0 * 31) ^ e1) & PAIR_CACHE_MASK;
          if (
            pairStamp[slot] === lpMark &&
            pairE0[slot] === e0 &&
            pairE1[slot] === e1
          ) {
            deg = baseDegree + uAdjCount + pairExt[slot]!;
          } else {
            let extCount: number = 0;
            extWalk++;
            const mark: number = extWalk;
            for (let j: number = 0; j < 2; j++) {
              const members: number[] = elList[uElems[j]!]!;
              let kept: number = 0;
              for (let k: number = 0; k < members.length; k++) {
                const x: number = members[k]!;
                if (eliminated[x] === 0) {
                  members[kept++] = x;
                  if (seen[x] !== lpMark && extSeen[x] !== mark) {
                    extSeen[x] = mark;
                    extCount++;
                  }
                }
              }
              members.length = kept;
            }
            pairStamp[slot] = lpMark;
            pairE0[slot] = e0;
            pairE1[slot] = e1;
            pairExt[slot] = extCount;
            deg = baseDegree + uAdjCount + extCount;
          }
        } else {
          // General exact external union across `uElems[0 .. uElemCount - 2]`,
          // disjoint from `adj[u]`, compacting dead entries in place.
          let extCount: number = 0;
          extWalk++;
          const mark: number = extWalk;
          const otherElems: number = uElemCount - 1;
          for (let j: number = 0; j < otherElems; j++) {
            const members: number[] = elList[uElems[j]!]!;
            let kept: number = 0;
            for (let k: number = 0; k < members.length; k++) {
              const x: number = members[k]!;
              if (eliminated[x] === 0) {
                members[kept++] = x;
                if (seen[x] !== lpMark && extSeen[x] !== mark) {
                  extSeen[x] = mark;
                  extCount++;
                }
              }
            }
            members.length = kept;
          }
          deg = baseDegree + uAdjCount + extCount;
        }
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
          let kept: number = 0;
          for (let k: number = 0; k < members.length; k++) {
            const x: number = members[k]!;
            if (eliminated[x] === 0) {
              members[kept++] = x;
              if (seen[x] !== lpMark && extSeen[x] !== mark) {
                extSeen[x] = mark;
                deg++;
              }
            }
          }
          members.length = kept;
        }
      }

      const prev: number = degrees[u]!;
      if (prev !== deg) {
        degrees[u] = deg;
        repairHeap(positions[u]!, deg < prev);
      }
    }
  }
  return order;
}
