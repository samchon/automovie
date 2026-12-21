/**
 * Deterministic level-set nested dissection for large symmetric positive
 * definite graphs (`m === 0`, `n >= 512`).
 *
 * Uses a 2-BFS pseudo-peripheral vertex finder (George & Liu 1979, ACM TOMS
 * 5(1):58-62) with integrated connected-component splitting to extract thin
 * balanced vertex separators recursively down to leaves of <= 16 vertices.
 * Produces asymptotically lower fill (`O(n log n)`) and smaller root fronts
 * (`O(sqrt(n))`) than minimum-degree on 2D/3D mesh stencils.
 */
export function orderSpdNestedDissection(
  n: number,
  edgeRows: Int32Array,
  edgeColumns: Int32Array,
  edgeCount: number,
): Int32Array {
  // Build deduplicated symmetric CSR adjacency using flat Int32Arrays.
  const degree: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < edgeCount; i++) {
    const u: number = edgeRows[i]!;
    const v: number = edgeColumns[i]!;
    if (u === v) continue;
    degree[u] = degree[u]! + 1;
    degree[v] = degree[v]! + 1;
  }
  const rawStart: Int32Array = new Int32Array(n + 1);
  let totalRaw: number = 0;
  for (let i: number = 0; i < n; i++) {
    rawStart[i] = totalRaw;
    totalRaw += degree[i]!;
  }
  rawStart[n] = totalRaw;
  const cursor: Int32Array = rawStart.slice(0, n);
  const rawAdj: Int32Array = new Int32Array(totalRaw);
  for (let i: number = 0; i < edgeCount; i++) {
    const u: number = edgeRows[i]!;
    const v: number = edgeColumns[i]!;
    if (u === v) continue;
    rawAdj[cursor[u]!] = v;
    cursor[u] = cursor[u]! + 1;
    rawAdj[cursor[v]!] = u;
    cursor[v] = cursor[v]! + 1;
  }

  // Deduplicate adjacency lists in place.
  const adjStart: Int32Array = new Int32Array(n + 1);
  const adjNodes: Int32Array = new Int32Array(totalRaw);
  const dupStamp: Int32Array = new Int32Array(n).fill(-1);
  let uniqueLen: number = 0;
  for (let u: number = 0; u < n; u++) {
    adjStart[u] = uniqueLen;
    const end: number = rawStart[u + 1]!;
    for (let at: number = rawStart[u]!; at < end; at++) {
      const v: number = rawAdj[at]!;
      if (dupStamp[v] !== u) {
        dupStamp[v] = u;
        adjNodes[uniqueLen++] = v;
      }
    }
  }
  adjStart[n] = uniqueLen;

  const order: Int32Array = new Int32Array(n);
  const nodes: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; i++) nodes[i] = i;

  // Flat reusable scratch arrays for iterative nested dissection.
  const partStamp: Int32Array = new Int32Array(n);
  const visitStamp: Int32Array = new Int32Array(n);
  const dist: Int32Array = new Int32Array(n);
  const queue: Int32Array = new Int32Array(n);
  const levelCount: Int32Array = new Int32Array(n + 1);
  const levelStart: Int32Array = new Int32Array(n + 2);
  const sepFlag: Int32Array = new Int32Array(n);
  const compOffsets: Int32Array = new Int32Array(n + 1);
  const scratchA: Int32Array = new Int32Array(n);
  const scratchB: Int32Array = new Int32Array(n);
  const scratchS: Int32Array = new Int32Array(n);

  // Explicit task stack: (start, count, outPos).
  const maxTasks: number = Math.max(64, 4 * n);
  const stackStart: Int32Array = new Int32Array(maxTasks);
  const stackCount: Int32Array = new Int32Array(maxTasks);
  const stackOut: Int32Array = new Int32Array(maxTasks);
  let sp: number = 0;
  stackStart[sp] = 0;
  stackCount[sp] = n;
  stackOut[sp] = 0;
  sp++;

  let activeMark: number = 0;
  let bfsMark: number = 0;
  let sepMark: number = 0;

  while (sp > 0) {
    sp--;
    const start: number = stackStart[sp]!;
    const count: number = stackCount[sp]!;
    const outPos: number = stackOut[sp]!;
    if (count === 0) continue;
    if (count === 1) {
      order[outPos] = nodes[start]!;
      continue;
    }

    activeMark++;
    const mark: number = activeMark;
    for (let i: number = 0; i < count; i++) {
      partStamp[nodes[start + i]!] = mark;
    }

    if (count <= 20) {
      orderSmallSubgraph(
        nodes,
        start,
        count,
        outPos,
        mark,
        partStamp,
        adjStart,
        adjNodes,
        order,
        scratchA,
      );
      continue;
    }

    // BFS #1 from `nodes[start]`: simultaneously checks connectivity and finds
    // a far vertex for the pseudo-peripheral second sweep.
    bfsMark++;
    let vMark: number = bfsMark;
    let head: number = 0;
    let tail: number = 0;
    const firstSeed: number = nodes[start]!;
    visitStamp[firstSeed] = vMark;
    dist[firstSeed] = 0;
    queue[tail++] = firstSeed;
    let deepest: number = 0;
    while (head < tail) {
      const u: number = queue[head++]!;
      const nextDist: number = dist[u]! + 1;
      const aEnd: number = adjStart[u + 1]!;
      for (let at: number = adjStart[u]!; at < aEnd; at++) {
        const v: number = adjNodes[at]!;
        if (partStamp[v] === mark && visitStamp[v] !== vMark) {
          visitStamp[v] = vMark;
          dist[v] = nextDist;
          if (nextDist > deepest) deepest = nextDist;
          queue[tail++] = v;
        }
      }
    }

    // Disconnected subgraph: finish gathering remaining components and recurse.
    if (tail < count) {
      let compCount: number = 1;
      compOffsets[0] = 0;
      for (let i: number = 1; i < count; i++) {
        const root: number = nodes[start + i]!;
        if (visitStamp[root] === vMark) continue;
        compOffsets[compCount++] = tail;
        head = tail;
        visitStamp[root] = vMark;
        queue[tail++] = root;
        while (head < tail) {
          const u: number = queue[head++]!;
          const aEnd: number = adjStart[u + 1]!;
          for (let at: number = adjStart[u]!; at < aEnd; at++) {
            const v: number = adjNodes[at]!;
            if (partStamp[v] === mark && visitStamp[v] !== vMark) {
              visitStamp[v] = vMark;
              queue[tail++] = v;
            }
          }
        }
      }
      compOffsets[compCount] = tail;
      for (let i: number = 0; i < count; i++) nodes[start + i] = queue[i]!;
      let curOut: number = outPos;
      for (let c: number = 0; c < compCount; c++) {
        const cStart: number = compOffsets[c]!;
        const cLen: number = compOffsets[c + 1]! - cStart;
        stackStart[sp] = start + cStart;
        stackCount[sp] = cLen;
        stackOut[sp] = curOut;
        sp++;
        curOut += cLen;
      }
      continue;
    }

    // BFS #2 from the last vertex reached in BFS #1 (far endpoint, O(1) lookup).
    // If BFS #2 gives a deeper level structure, keep it; otherwise reuse it as
    // a pseudo-peripheral structure.
    const farSeed: number = queue[tail - 1]!;
    bfsMark++;
    vMark = bfsMark;
    head = 0;
    tail = 0;
    visitStamp[farSeed] = vMark;
    dist[farSeed] = 0;
    queue[tail++] = farSeed;
    deepest = 0;
    while (head < tail) {
      const u: number = queue[head++]!;
      const nextDist: number = dist[u]! + 1;
      const aEnd: number = adjStart[u + 1]!;
      for (let at: number = adjStart[u]!; at < aEnd; at++) {
        const v: number = adjNodes[at]!;
        if (partStamp[v] === mark && visitStamp[v] !== vMark) {
          visitStamp[v] = vMark;
          dist[v] = nextDist;
          if (nextDist > deepest) deepest = nextDist;
          queue[tail++] = v;
        }
      }
    }

    if (deepest < 3) {
      orderSmallSubgraph(
        nodes,
        start,
        count,
        outPos,
        mark,
        partStamp,
        adjStart,
        adjNodes,
        order,
        scratchA,
      );
      continue;
    }

    // Build level ranges from `queue` (already sorted by ascending `dist`).
    for (let l: number = 0; l <= deepest; l++) levelCount[l] = 0;
    for (let i: number = 0; i < count; i++) {
      const l: number = dist[queue[i]!]!;
      levelCount[l] = levelCount[l]! + 1;
    }
    let acc: number = 0;
    for (let l: number = 0; l <= deepest; l++) {
      levelStart[l] = acc;
      acc += levelCount[l]!;
    }
    levelStart[deepest + 1] = acc;

    // Pick the balanced level `L` (35%-65% prefix) with the thinnest exact vertex
    // separator `S(L) = { u in level L : u has an active neighbor in level L + 1 }`.
    const lowTarget: number = Math.floor(count * 0.35);
    const highTarget: number = Math.ceil(count * 0.65);
    let bestLevel: number = -1;
    let bestSepSize: number = count + 1;
    let bestBalance: number = count + 1;
    const halfCount: number = count * 0.5;

    for (let l: number = 1; l < deepest; l++) {
      const before: number = levelStart[l]!;
      if (before < lowTarget || before > highTarget) continue;
      let sepSize: number = 0;
      const lEnd: number = levelStart[l + 1]!;
      for (let i: number = before; i < lEnd; i++) {
        const u: number = queue[i]!;
        const aEnd: number = adjStart[u + 1]!;
        for (let at: number = adjStart[u]!; at < aEnd; at++) {
          const v: number = adjNodes[at]!;
          if (partStamp[v] === mark && dist[v] === l + 1) {
            sepSize++;
            break;
          }
        }
      }
      const balance: number = Math.abs(before - halfCount);
      if (
        sepSize < bestSepSize ||
        (sepSize === bestSepSize && balance < bestBalance)
      ) {
        bestSepSize = sepSize;
        bestBalance = balance;
        bestLevel = l;
      }
    }

    if (bestLevel === -1) {
      let bestDistHalf: number = count + 1;
      for (let l: number = 1; l < deepest; l++) {
        const balance: number = Math.abs(levelStart[l]! - halfCount);
        if (balance < bestDistHalf) {
          bestDistHalf = balance;
          bestLevel = l;
        }
      }
    }

    // Partition into A, B, and thin vertex separator S.
    sepMark++;
    const sMark: number = sepMark;
    const bStart: number = levelStart[bestLevel]!;
    const bEnd: number = levelStart[bestLevel + 1]!;
    for (let i: number = bStart; i < bEnd; i++) {
      const u: number = queue[i]!;
      const aEnd: number = adjStart[u + 1]!;
      for (let at: number = adjStart[u]!; at < aEnd; at++) {
        const v: number = adjNodes[at]!;
        if (partStamp[v] === mark && dist[v] === bestLevel + 1) {
          sepFlag[u] = sMark;
          break;
        }
      }
    }

    let nA: number = 0;
    let nB: number = 0;
    let nS: number = 0;
    for (let i: number = 0; i < count; i++) {
      const u: number = queue[i]!;
      const d: number = dist[u]!;
      if (d < bestLevel) {
        scratchA[nA++] = u;
      } else if (d > bestLevel) {
        scratchB[nB++] = u;
      } else if (sepFlag[u] === sMark) {
        scratchS[nS++] = u;
      } else {
        scratchA[nA++] = u;
      }
    }

    if (nA === 0 || nB === 0 || nS * 2 >= count) {
      orderSmallSubgraph(
        nodes,
        start,
        count,
        outPos,
        mark,
        partStamp,
        adjStart,
        adjNodes,
        order,
        scratchA,
      );
      continue;
    }

    for (let i: number = 0; i < nA; i++) nodes[start + i] = scratchA[i]!;
    for (let i: number = 0; i < nB; i++) nodes[start + nA + i] = scratchB[i]!;
    for (let i: number = 0; i < nS; i++) {
      order[outPos + nA + nB + i] = scratchS[i]!;
    }

    stackStart[sp] = start + nA;
    stackCount[sp] = nB;
    stackOut[sp] = outPos + nA;
    sp++;
    stackStart[sp] = start;
    stackCount[sp] = nA;
    stackOut[sp] = outPos;
    sp++;
  }

  return order;
}

/**
 * Order a small subgraph (`count <= 20`, or non-separable dense block) by
 * ascending local degree (tie-breaking by vertex ordinal) directly into `order`.
 */
function orderSmallSubgraph(
  nodes: Int32Array,
  start: number,
  count: number,
  outPos: number,
  mark: number,
  partStamp: Int32Array,
  adjStart: Int32Array,
  adjNodes: Int32Array,
  order: Int32Array,
  degBuf: Int32Array,
): void {
  for (let i: number = 0; i < count; i++) {
    const u: number = nodes[start + i]!;
    let d: number = 0;
    const aEnd: number = adjStart[u + 1]!;
    for (let at: number = adjStart[u]!; at < aEnd; at++) {
      if (partStamp[adjNodes[at]!] === mark) d++;
    }
    degBuf[i] = d;
    order[outPos + i] = u;
  }
  for (let i: number = 1; i < count; i++) {
    const keyU: number = order[outPos + i]!;
    const keyD: number = degBuf[i]!;
    let j: number = i - 1;
    while (
      j >= 0 &&
      (degBuf[j]! > keyD || (degBuf[j] === keyD && order[outPos + j]! > keyU))
    ) {
      degBuf[j + 1] = degBuf[j]!;
      order[outPos + j + 1] = order[outPos + j]!;
      j--;
    }
    degBuf[j + 1] = keyD;
    order[outPos + j + 1] = keyU;
  }
}
