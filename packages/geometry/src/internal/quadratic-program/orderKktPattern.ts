import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";

/**
 * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
 *
 * Uses George & Liu's quotient-graph representation (1989, "The Evolution of
 * the Minimum Degree Ordering Algorithm", SIAM Review 31(1):1-19) with flat
 * CSR initial adjacency, element absorption, general exact indistinguishable
 * mass elimination (Theorem 2), a 256-slot exact element-set union cache, and
 * a cache-local 4-ary `Float64Array`-keyed min-heap while computing exact live
 * degrees and breaking ties by original ordinal so the returned elimination
 * permutation is bit-for-bit identical to explicit-clique minimum degree.
 */
export function orderKktPattern(
  data: IQuadraticData,
  onDegreeScan?: (directNeighbors: number) => void,
): Int32Array {
  const n: number = data.n;
  const m: number = data.m;
  const size: number = n + m;
  if (size === 0) return new Int32Array(0);
  if (size - 1 > 0x7fffffff)
    throw new RangeError("Quadratic ordinals exceed int32 storage.");

  const columns: Int32Array = data.columns;
  const rows: Int32Array = data.rows;
  const edges: readonly IQuadraticEdge[] | undefined = data.edges;
  const edgeCount: number = edges !== undefined ? edges.length : 0;
  // Every degree is zero, so the ordinal alone owns every tie.
  if (rows.length === 0 && edgeCount === 0) {
    const isolated: Int32Array = new Int32Array(size);
    for (let i: number = 0; i < size; ++i) isolated[i] = i;
    return isolated;
  }

  // The largest heap key is (size - 1) * size + size - 1.
  if (size * size > Number.MAX_SAFE_INTEGER + 1)
    throw new RangeError("Quadratic degree keys exceed exact binary64 integers.");
  if (edgeCount > 0x7fffffff || rows.length > 0x7fffffff)
    throw new RangeError("Quadratic source indices exceed int32 storage.");

  // Pass 1: count exact initial direct adjacency degrees (deduplicating A).
  const adjLen: Int32Array = new Int32Array(size);
  const joined: Int32Array = m > 0
    ? new Int32Array(m).fill(-1)
    : new Int32Array(0);
  if (m > 0 && rows.length > 0) {
    for (let column: number = 0; column < n; column++) {
      const end: number = columns[column + 1]!;
      for (let at: number = columns[column]!; at < end; at++) {
        const r: number = rows[at]!;
        if (joined[r] === column) continue;
        joined[r] = column;
        adjLen[column] = adjLen[column]! + 1;
        const row: number = n + r;
        adjLen[row] = adjLen[row]! + 1;
      }
    }
  }
  for (let i: number = 0; i < edgeCount; i++) {
    const edge: IQuadraticEdge = edges![i]!;
    adjLen[edge.row] = adjLen[edge.row]! + 1;
    adjLen[edge.column] = adjLen[edge.column]! + 1;
  }

  // Pass 2: pack direct adjacency into one flat CSR Int32Array (only shrinks).
  const adjStart: Int32Array = new Int32Array(size + 1);
  let totalAdj: number = 0;
  for (let i: number = 0; i < size; i++) {
    adjStart[i] = totalAdj;
    totalAdj += adjLen[i]!;
    if (adjLen[i]! < 0 || totalAdj > 0x7fffffff)
      throw new RangeError("Quadratic adjacency exceeds int32 storage.");
  }
  adjStart[size] = totalAdj;
  const adjNodes: Int32Array = new Int32Array(totalAdj);
  const cursor: Int32Array = adjStart.slice(0, size);
  if (m > 0) {
    joined.fill(-1);
    for (let column: number = 0; column < n; column++) {
      const end: number = columns[column + 1]!;
      for (let at: number = columns[column]!; at < end; at++) {
        const r: number = rows[at]!;
        if (joined[r] === column) continue;
        joined[r] = column;
        const row: number = n + r;
        adjNodes[cursor[column]!] = row;
        cursor[column] = cursor[column]! + 1;
        adjNodes[cursor[row]!] = column;
        cursor[row] = cursor[row]! + 1;
      }
    }
  }
  if (edgeCount > 0) {
    for (let i: number = 0; i < edgeCount; i++) {
      const edge: IQuadraticEdge = edges![i]!;
      const u: number = edge.row;
      const v: number = edge.column;
      adjNodes[cursor[u]!] = v;
      cursor[u] = cursor[u]! + 1;
      adjNodes[cursor[v]!] = u;
      cursor[v] = cursor[v]! + 1;
    }
    // A Hessian may contribute several values to the same pair. Preserve
    // those slots in the factor but count the neighbor once before heapify.
    const dupMark: Int32Array = cursor.fill(-1, 0, n);
    for (let u: number = 0; u < n; u++) {
      const start: number = adjStart[u]!;
      const end: number = start + adjLen[u]!;
      let write: number = start;
      for (let j: number = start; j < end; j++) {
        const v: number = adjNodes[j]!;
        if (v < n) {
          if (dupMark[v] === u) continue;
          dupMark[v] = u;
        }
        if (write !== j) adjNodes[write] = v;
        ++write;
      }
      adjLen[u] = write - start;
    }
  }

  // Store up to 4 live element IDs inline per vertex in one flat Int32Array;
  // allocate a JS overflow array only for rare vertices exceeding 4 elements.
  const elemInline: Int32Array = new Int32Array(4 * size);
  const elemLen: Int32Array = new Int32Array(size);
  const elemOverflow: Array<number[] | undefined> = new Array<
    number[] | undefined
  >(size);
  const pElemsBuf: Int32Array = new Int32Array(size);

  // Flat growable Int32Array arena storing all live element member lists
  // without per-step Int32Array allocations.
  // Element offsets occupy signed 32-bit entries. Grow by multiplication
  // because a signed shift wraps before the largest representable offset.
  const maxPool: number = 0x7fffffff;
  let elPoolCap: number = Math.min(maxPool, Math.max(1024, totalAdj * 2));
  let elPool: Int32Array = new Int32Array(elPoolCap);
  let elPoolUsed: number = 0;
  const elOff: Int32Array = new Int32Array(size);
  const elLen: Int32Array = new Int32Array(size);

  function ensureElPool(extra: number): void {
    const need: number = elPoolUsed + extra;
    if (need <= elPoolCap) return;
    if (need > maxPool)
      throw new RangeError("Quadratic element offsets exceed int32 storage.");
    elPoolCap = Math.min(maxPool, Math.max(need, 2 * elPoolCap));
    const next: Int32Array = new Int32Array(elPoolCap);
    next.set(elPool.subarray(0, elPoolUsed));
    elPool = next;
  }

  // Cache-local 4-ary min-heap storing packed keys `deg * size + id` directly
  // in `Float64Array` (exact integers up to 2^53) to avoid random `degrees[]`
  // reads during sift-up / sift-down.
  const heap: Int32Array = new Int32Array(size);
  const heapKey: Float64Array = new Float64Array(size);
  const degrees: Int32Array = new Int32Array(size);
  const positions: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; i++) {
    const d: number = adjLen[i]!;
    heap[i] = i;
    degrees[i] = d;
    heapKey[i] = d * size + i;
    positions[i] = i;
  }
  let heapLen: number = size;

  /** Restore 4-ary min-heap order at `start`, rising only when `rise` is true. */
  function repairHeap(start: number, rise: boolean): void {
    let at: number = start;
    const id: number = heap[at]!;
    const key: number = heapKey[at]!;
    if (rise) {
      while (at > 0) {
        const parent: number = (at - 1) >>> 2;
        const pkey: number = heapKey[parent]!;
        if (pkey <= key) break;
        const pid: number = heap[parent]!;
        heap[at] = pid;
        heapKey[at] = pkey;
        positions[pid] = at;
        at = parent;
      }
    }
    while (true) {
      const first: number = (at << 2) + 1;
      if (first >= heapLen) break;
      let best: number = first;
      let bestKey: number = heapKey[first]!;
      const c1: number = first + 1;
      if (c1 < heapLen) {
        const k1: number = heapKey[c1]!;
        if (k1 < bestKey) {
          best = c1;
          bestKey = k1;
        }
        const c2: number = first + 2;
        if (c2 < heapLen) {
          const k2: number = heapKey[c2]!;
          if (k2 < bestKey) {
            best = c2;
            bestKey = k2;
          }
          const c3: number = first + 3;
          if (c3 < heapLen) {
            const k3: number = heapKey[c3]!;
            if (k3 < bestKey) {
              best = c3;
              bestKey = k3;
            }
          }
        }
      }
      if (key <= bestKey) break;
      const cid: number = heap[best]!;
      heap[at] = cid;
      heapKey[at] = bestKey;
      positions[cid] = at;
      at = best;
    }
    heap[at] = id;
    heapKey[at] = key;
    positions[id] = at;
  }

  function removeFromHeap(u: number): void {
    const pos: number = positions[u]!;
    positions[u] = -1;
    heapLen--;
    if (pos < heapLen) {
      const tail: number = heap[heapLen]!;
      const tailKey: number = heapKey[heapLen]!;
      heap[pos] = tail;
      heapKey[pos] = tailKey;
      positions[tail] = pos;
      repairHeap(pos, true);
    }
  }

  const order: Int32Array = new Int32Array(size);
  const eliminated: Uint8Array = new Uint8Array(size);
  const elDead: Uint8Array = new Uint8Array(size);
  const seen: Int32Array = new Int32Array(size);
  const extSeen: Int32Array = new Int32Array(size);
  const elExtStamp: Int32Array = new Int32Array(size);
  const elExtCount: Int32Array = new Int32Array(size);
  const pairStamp: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const pairE0: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const pairE1: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const pairExt: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const setStamp: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const setLen: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const setHash: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const setRef: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const setExt: Int32Array = new Int32Array(SET_CACHE_MASK + 1);
  const lpBuf: Int32Array = new Int32Array(size);
  const lpDegBuf: Int32Array = new Int32Array(size);
  const batch: number[] = [];
  let walk: number = 0;
  let extWalk: number = 0;

  function nextExternalMark(): number {
    if (extWalk === 0x7fffffff) {
      extSeen.fill(0);
      extWalk = 0;
    }
    return ++extWalk;
  }

  if (size > 1) {
    for (let at: number = (size - 2) >> 2; at >= 0; at--) {
      repairHeap(at, false);
    }
  }

  for (let step: number = 0; step < size; step++) {
    const id: number = heap[0]!;
    heapLen--;
    if (heapLen !== 0) {
      const last: number = heap[heapLen]!;
      heap[0] = last;
      heapKey[0] = heapKey[heapLen]!;
      positions[last] = 0;
      repairHeap(0, false);
    }
    positions[id] = -1;
    eliminated[id] = 1;
    order[step] = id;

    // Prune dead direct edges on the eliminated pivot in place in CSR slice.
    const pStart: number = adjStart[id]!;
    const pEnd: number = pStart + adjLen[id]!;
    let pWrite: number = pStart;
    for (let i: number = pStart; i < pEnd; i++) {
      const u: number = adjNodes[i]!;
      if (eliminated[u] === 0) adjNodes[pWrite++] = u;
    }
    const pAdjCount: number = pWrite - pStart;
    adjLen[id] = 0;

    const pOrigLen: number = elemLen[id]!;
    const pOver: number[] | undefined = elemOverflow[id];
    let pElemCount: number = 0;
    if (pOver === undefined) {
      const pBase: number = id << 2;
      for (let i: number = 0; i < pOrigLen; i++) {
        const e: number = elemInline[pBase + i]!;
        if (elDead[e] === 0) pElemsBuf[pElemCount++] = e;
      }
    } else {
      for (let i: number = 0; i < pOrigLen; i++) {
        const e: number = pOver[i]!;
        if (elDead[e] === 0) pElemsBuf[pElemCount++] = e;
      }
      elemOverflow[id] = undefined;
    }
    elemLen[id] = 0;

    if (pAdjCount === 0 && pElemCount === 0) continue;

    // A leaf creates no fill. Only its neighbor loses a degree. Leave the
    // dead edge for the next traversal instead of scanning the row now and
    // adding a singleton element that every later pivot would have to visit.
    if (pAdjCount === 1 && pElemCount === 0) {
      const neighbor: number = adjNodes[pStart]!;
      const pos: number = positions[neighbor]!;
      const degree: number = degrees[neighbor]! - 1;
      degrees[neighbor] = degree;
      heapKey[pos] = degree * size + neighbor;
      repairHeap(pos, true);
      continue;
    }

    // Simplicial mass-elimination fast path: pivot belongs only to one live
    // element `e` and has no extra direct edges, so eliminating it adds zero
    // fill edges.
    if (pAdjCount === 0 && pElemCount === 1) {
      const e: number = pElemsBuf[0]!;
      const minDeg: number = degrees[id]!;
      const listOff: number = elOff[e]!;
      const listEnd: number = listOff + elLen[e]!;
      batch.length = 0;
      let write: number = listOff;
      for (let i: number = listOff; i < listEnd; i++) {
        const u: number = elPool[i]!;
        if (eliminated[u] !== 0) continue;
        if (degrees[u] === minDeg) {
          eliminated[u] = 1;
          adjLen[u] = 0;
          elemLen[u] = 0;
          elemOverflow[u] = undefined;
          removeFromHeap(u);
          batch.push(u);
        } else {
          elPool[write++] = u;
        }
      }
      if (batch.length > 1) batch.sort((a: number, b: number): number => a - b);
      for (let i: number = 0; i < batch.length; i++) {
        order[++step] = batch[i]!;
      }
      const drop: number = 1 + batch.length;
      const kept: number = write - listOff;
      elLen[e] = kept;
      if (kept === 0) {
        elDead[e] = 1;
      } else {
        for (let i: number = listOff; i < write; i++) {
          const u: number = elPool[i]!;
          const nextDeg: number = degrees[u]! - drop;
          degrees[u] = nextDeg;
          const pos: number = positions[u]!;
          heapKey[pos] = nextDeg * size + u;
          repairHeap(pos, true);
        }
      }
      continue;
    }

    // General quotient-graph elimination: absorb adjacent elements into `id`.
    walk++;
    const lpMark: number = walk;
    seen[id] = lpMark;
    let lpCount: number = 0;
    for (let i: number = pStart; i < pWrite; i++) {
      const u: number = adjNodes[i]!;
      if (seen[u] !== lpMark) {
        seen[u] = lpMark;
        lpBuf[lpCount++] = u;
      }
    }
    for (let i: number = 0; i < pElemCount; i++) {
      const e: number = pElemsBuf[i]!;
      elDead[e] = 1;
      const mOff: number = elOff[e]!;
      const mEnd: number = mOff + elLen[e]!;
      elLen[e] = 0;
      for (let j: number = mOff; j < mEnd; j++) {
        const u: number = elPool[j]!;
        if (eliminated[u] === 0 && seen[u] !== lpMark) {
          seen[u] = lpMark;
          lpBuf[lpCount++] = u;
        }
      }
    }

    if (lpCount === 0) continue;
    const baseDegree: number = lpCount - 1;
    batch.length = 0;
    let kept: number = 0;

    for (let i: number = 0; i < lpCount; i++) {
      const u: number = lpBuf[i]!;
      // Prune eliminated vertices and edges already covered by element `id`.
      const uStart: number = adjStart[u]!;
      const uEnd: number = uStart + adjLen[u]!;
      onDegreeScan?.(uEnd - uStart);
      let uWrite: number = uStart;
      for (let j: number = uStart; j < uEnd; j++) {
        const x: number = adjNodes[j]!;
        if (eliminated[x] === 0 && seen[x] !== lpMark) adjNodes[uWrite++] = x;
      }
      const uAdjCount: number = uWrite - uStart;
      adjLen[u] = uAdjCount;

      // Prune absorbed elements and attach the new element `id`.
      const uBase: number = u << 2;
      const uOrigLen: number = elemLen[u]!;
      let uOver: number[] | undefined = elemOverflow[u];
      let uElemCount: number = 0;
      if (uOver === undefined) {
        for (let j: number = 0; j < uOrigLen; j++) {
          const e: number = elemInline[uBase + j]!;
          if (elDead[e] === 0) elemInline[uBase + uElemCount++] = e;
        }
        if (uElemCount < 4) {
          elemInline[uBase + uElemCount] = id;
          uElemCount++;
        } else {
          uOver = [
            elemInline[uBase]!,
            elemInline[uBase + 1]!,
            elemInline[uBase + 2]!,
            elemInline[uBase + 3]!,
            id,
          ];
          elemOverflow[u] = uOver;
          uElemCount = 5;
        }
      } else {
        for (let j: number = 0; j < uOrigLen; j++) {
          const e: number = uOver[j]!;
          if (elDead[e] === 0) uOver[uElemCount++] = e;
        }
        if (uElemCount < 4) {
          for (let j: number = 0; j < uElemCount; j++)
            elemInline[uBase + j] = uOver[j]!;
          elemInline[uBase + uElemCount] = id;
          uElemCount++;
          elemOverflow[u] = undefined;
          uOver = undefined;
        } else {
          uOver.length = uElemCount;
          uOver.push(id);
          uElemCount++;
        }
      }
      elemLen[u] = uElemCount;

      let deg: number;
      if (uElemCount === 1) {
        deg = baseDegree + uAdjCount;
      } else if (uElemCount === 2) {
        const e2: number = elemInline[uBase]!;
        if (elExtStamp[e2] !== lpMark) {
          const mOff: number = elOff[e2]!;
          const mEnd: number = mOff + elLen[e2]!;
          let mWrite: number = mOff;
          let extCount: number = 0;
          for (let j: number = mOff; j < mEnd; j++) {
            const x: number = elPool[j]!;
            if (eliminated[x] === 0) {
              elPool[mWrite++] = x;
              if (seen[x] !== lpMark) extCount++;
            }
          }
          elLen[e2] = mWrite - mOff;
          elExtCount[e2] = extCount;
          elExtStamp[e2] = lpMark;
        }
        deg = baseDegree + uAdjCount + elExtCount[e2]!;
      } else if (uElemCount === 3) {
        const e0: number = elemInline[uBase]!;
        const e1: number = elemInline[uBase + 1]!;
        const slot: number = ((e0 * 31) ^ e1) & SET_CACHE_MASK;
        if (
          pairStamp[slot] === lpMark &&
          pairE0[slot] === e0 &&
          pairE1[slot] === e1
        ) {
          deg = baseDegree + uAdjCount + pairExt[slot]!;
        } else {
          let extCount: number = 0;
          const mark: number = nextExternalMark();
          for (let j: number = 0; j < 2; j++) {
            const e: number = j === 0 ? e0 : e1;
            const mOff: number = elOff[e]!;
            const mEnd: number = mOff + elLen[e]!;
            let mWrite: number = mOff;
            for (let k: number = mOff; k < mEnd; k++) {
              const x: number = elPool[k]!;
              if (eliminated[x] === 0) {
                elPool[mWrite++] = x;
                if (seen[x] !== lpMark && extSeen[x] !== mark) {
                  extSeen[x] = mark;
                  extCount++;
                }
              }
            }
            elLen[e] = mWrite - mOff;
          }
          pairStamp[slot] = lpMark;
          pairE0[slot] = e0;
          pairE1[slot] = e1;
          pairExt[slot] = extCount;
          deg = baseDegree + uAdjCount + extCount;
        }
      } else {
        // General exact element-set hash cache for `otherElems >= 3`.
        const otherElems: number = uElemCount - 1;
        let h: number = 2166136261 | 0;
        if (uOver === undefined) {
          for (let j: number = 0; j < otherElems; j++) {
            h = Math.imul(h ^ elemInline[uBase + j]!, 16777619);
          }
        } else {
          for (let j: number = 0; j < otherElems; j++) {
            h = Math.imul(h ^ uOver[j]!, 16777619);
          }
        }
        const slot: number = (h ^ (h >>> 16)) & SET_CACHE_MASK;
        let hit: boolean = false;
        if (
          setStamp[slot] === lpMark &&
          setLen[slot] === otherElems &&
          setHash[slot] === h
        ) {
          const ref: number = setRef[slot]!;
          const refOver: number[] | undefined = elemOverflow[ref];
          hit = true;
          if (uOver === undefined && refOver === undefined) {
            const rBase: number = ref << 2;
            for (let j: number = 0; j < otherElems; j++) {
              if (elemInline[rBase + j] !== elemInline[uBase + j]) {
                hit = false;
                break;
              }
            }
          } else if (uOver !== undefined && refOver !== undefined) {
            for (let j: number = 0; j < otherElems; j++) {
              if (refOver[j] !== uOver[j]) {
                hit = false;
                break;
              }
            }
          } else {
            hit = false;
          }
        }
        if (hit) {
          deg = baseDegree + uAdjCount + setExt[slot]!;
        } else {
          let extCount: number = 0;
          const mark: number = nextExternalMark();
          for (let j: number = 0; j < otherElems; j++) {
            const e: number =
              uOver === undefined ? elemInline[uBase + j]! : uOver[j]!;
            const mOff: number = elOff[e]!;
            const mEnd: number = mOff + elLen[e]!;
            let mWrite: number = mOff;
            for (let k: number = mOff; k < mEnd; k++) {
              const x: number = elPool[k]!;
              if (eliminated[x] === 0) {
                elPool[mWrite++] = x;
                if (seen[x] !== lpMark && extSeen[x] !== mark) {
                  extSeen[x] = mark;
                  extCount++;
                }
              }
            }
            elLen[e] = mWrite - mOff;
          }
          setStamp[slot] = lpMark;
          setLen[slot] = otherElems;
          setHash[slot] = h;
          setRef[slot] = u;
          setExt[slot] = extCount;
          deg = baseDegree + uAdjCount + extCount;
        }
      }

      if (deg === baseDegree) {
        eliminated[u] = 1;
        adjLen[u] = 0;
        removeFromHeap(u);
        batch.push(u);
      } else {
        lpBuf[kept] = u;
        lpDegBuf[kept] = deg;
        kept++;
      }
    }

    const batchCount: number = batch.length;
    if (batchCount > 0) {
      if (batchCount > 1) batch.sort((a: number, b: number): number => a - b);
      for (let i: number = 0; i < batchCount; i++) {
        const u: number = batch[i]!;
        elemLen[u] = 0;
        elemOverflow[u] = undefined;
        order[++step] = u;
      }
    }

    if (kept === 0) {
      elDead[id] = 1;
      elLen[id] = 0;
      continue;
    }

    ensureElPool(kept);
    const dstOff: number = elPoolUsed;
    elOff[id] = dstOff;
    elLen[id] = kept;
    elPoolUsed = dstOff + kept;
    for (let i: number = 0; i < kept; i++) {
      const u: number = lpBuf[i]!;
      elPool[dstOff + i] = u;
      const nextDeg: number = lpDegBuf[i]! - batchCount;
      const prev: number = degrees[u]!;
      if (prev !== nextDeg) {
        degrees[u] = nextDeg;
        const pos: number = positions[u]!;
        heapKey[pos] = nextDeg * size + u;
        repairHeap(pos, nextDeg < prev);
      }
    }
  }
  return order;
}

const SET_CACHE_MASK: number = 255;
