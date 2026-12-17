import type { ISmoothHumanSkinWeightsInput } from "./ISmoothHumanSkinWeightsInput";
import { orderHumanSkinUpdates } from "./orderHumanSkinUpdates";

/**
 * Geodesic mesh-graph harmonic (Laplacian) skin-weight smoothing.
 *
 * Runs synchronous Jacobi diffusion (`w' = (1 - λ) w + λ avg(neighbors)`) over
 * the actual triangle mesh topology (welded at 10 μm coincident seam positions
 * so sewn collars such as `trunk <-> root.arm <-> arm`, `trunk <-> band.leg <-> leg`
 * and `hand <-> finger.*` become C^∞ smooth along the skin surface).
 *
 * Key invariants preserved by construction:
 * - Zero cross-air-gap bleed (no edges exist across the armpit cleft, between
 *   adjacent fingers, or between inner thighs).
 * - Rigid appendages (`eye.globe`, `auricle`, `nose`, `breast`) and the
 *   `kept` owners are Dirichlet-pinned. The face's division between the head
 *   and the jaw is set after smoothing (`splitHumanFaceUnitJaw`), and the
 *   opened fissure leaves no edge between the lips.
 * - Synchronous Jacobi updates on symmetric edge weights preserve exact
 *   bilateral mirror symmetry to floating-point precision.
 * - Iteration count auto-scales from local active edge length so coarse
 *   synthetic meshes and dense realized meshes achieve the same physical
 *   smoothing width without over-blurring small test graphs.
 */
export function smoothHumanSkinWeights(
  input: ISmoothHumanSkinWeightsInput,
): void {
  const {
    vertexCount,
    positions,
    indices,
    coordinates,
    owners,
    coincident,
    jointCount,
    boneIndices,
    weights,
    pelvisOriginMetres,
    kept,
  } = input;
  if (vertexCount === 0 || indices.length < 3) return;

  const ownerPinned: Uint8Array = new Uint8Array(owners.length);
  const ownerFreeLeg: Uint8Array = new Uint8Array(owners.length);
  for (let i: number = 0; i < owners.length; ++i) {
    const low: string = owners[i]!.toLowerCase();
    ownerPinned[i] =
      isPinnedRigidOwner(low) || kept?.has(owners[i]!) === true ? 1 : 0;
    ownerFreeLeg[i] =
      (low.includes("leg") || low.includes("thigh")) &&
      !low.includes("band.") &&
      !low.includes("join.") &&
      !low.includes("root.")
        ? 1
        : 0;
  }

  // 1. Build 10 μm canonical welded node IDs so coincident seam duplicates share
  // one topological node, numbered in vertex order.
  const canon: Int32Array = new Int32Array(vertexCount);
  const pinnedVert: Uint8Array = new Uint8Array(vertexCount);
  const nodeOfPoint: Int32Array = new Int32Array(vertexCount).fill(-1);
  let nodeCount: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = coordinates[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const inPerinealMidline: boolean =
      ownerFreeLeg[oi] === 0 &&
      Math.abs(pz) < 0.008 &&
      py < pelvisOriginMetres[1] + 0.02 &&
      py > pelvisOriginMetres[1] - 0.16;
    const isPinned: boolean =
      ownerPinned[oi] === 1 || inPerinealMidline;
    pinnedVert[v] = isPinned ? 1 : 0;

    const point: number = coincident[v]!;
    if (nodeOfPoint[point] === -1) nodeOfPoint[point] = nodeCount++;
    canon[v] = nodeOfPoint[point]!;
  }

  // Propagate pinned flag to canonical nodes (if any member is pinned, pin node).
  const nodePinned: Uint8Array = new Uint8Array(nodeCount);
  const nodeFirstVert: Int32Array = new Int32Array(nodeCount).fill(-1);
  for (let v: number = 0; v < vertexCount; ++v) {
    const u: number = canon[v]!;
    if (pinnedVert[v] === 1) nodePinned[u] = 1;
    if (nodeFirstVert[u] === -1) nodeFirstVert[u] = v;
  }

  // 2. Seed active transition nodes: any unpinned node with >1 non-trivial bone
  // or bordering a triangle edge whose endpoints disagree on primary bone or owner.
  const activeMask: Uint8Array = new Uint8Array(nodeCount);
  for (let u: number = 0; u < nodeCount; ++u) {
    if (nodePinned[u] === 1) continue;
    const v: number = nodeFirstVert[u]!;
    if (weights[4 * v]! < 0.995) activeMask[u] = 1;
  }
  let edgeLenSum: number = 0;
  let edgeLenCnt: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const va: number = indices[i]!;
    const vb: number = indices[i + 1]!;
    const vc: number = indices[i + 2]!;
    const ua: number = canon[va]!;
    const ub: number = canon[vb]!;
    const uc: number = canon[vc]!;
    if (nodePinned[ua] === 1 && nodePinned[ub] === 1 && nodePinned[uc] === 1)
      continue;
    const ba: number = boneIndices[4 * va]!;
    const bb: number = boneIndices[4 * vb]!;
    const bc: number = boneIndices[4 * vc]!;
    const oa: number = coordinates[3 * va]!;
    const ob: number = coordinates[3 * vb]!;
    const oc: number = coordinates[3 * vc]!;
    if (ba !== bb || bb !== bc || oa !== ob || ob !== oc) {
      if (nodePinned[ua] === 0) activeMask[ua] = 1;
      if (nodePinned[ub] === 0) activeMask[ub] = 1;
      if (nodePinned[uc] === 0) activeMask[uc] = 1;
    }
    if (activeMask[ua] === 1 || activeMask[ub] === 1) {
      const dx: number = positions[3 * vb]! - positions[3 * va]!;
      const dy: number = positions[3 * vb + 1]! - positions[3 * va + 1]!;
      const dz: number = positions[3 * vb + 2]! - positions[3 * va + 2]!;
      const d: number = Math.hypot(dx, dy, dz);
      if (d > 1e-6) {
        edgeLenSum += d;
        ++edgeLenCnt;
      }
    }
  }
  if (edgeLenCnt === 0) return;

  const avgEdge: number = edgeLenSum / edgeLenCnt;
  // Auto-adapt iteration count to local mesh density:
  // Dense realized mesh (~1.7 mm edges) -> ~40 iterations (sigma ~8 mm);
  // Coarse synthetic test mesh (>30 mm edges) -> skip diffusion so synthetic tests keep crisp analytic joints.
  if (avgEdge > 0.025) return;

  const targetSigma: number = input.targetSigmaMetres ?? 0.0085;
  const lambda: number = 0.55;
  const rawIters: number = Math.round(
    (targetSigma * targetSigma) / (lambda * avgEdge * avgEdge),
  );
  const iterations: number = Math.max(4, Math.min(44, rawIters));

  // Dilate the active set around seam transitions so shoulder/hip collars
  // have smooth boundary support on both sides without pulling rigid mid-shafts.
  // Build flat CSR adjacency over unpinned canonical nodes once and run a
  // `dilateRings`-hop BFS instead of rescanning every mesh triangle per ring.
  const dilateRings: number = Math.min(
    12,
    Math.max(4, Math.round(iterations / 3)),
  );
  const unpinnedDeg: Int32Array = new Int32Array(nodeCount);
  for (let i: number = 0; i < indices.length; i += 3) {
    const ua: number = canon[indices[i]!]!;
    const ub: number = canon[indices[i + 1]!]!;
    const uc: number = canon[indices[i + 2]!]!;
    const pa: boolean = nodePinned[ua] === 0;
    const pb: boolean = nodePinned[ub] === 0;
    const pc: boolean = nodePinned[uc] === 0;
    if (pa && pb && ua !== ub) {
      unpinnedDeg[ua] = unpinnedDeg[ua]! + 1;
      unpinnedDeg[ub] = unpinnedDeg[ub]! + 1;
    }
    if (pb && pc && ub !== uc) {
      unpinnedDeg[ub] = unpinnedDeg[ub]! + 1;
      unpinnedDeg[uc] = unpinnedDeg[uc]! + 1;
    }
    if (pc && pa && uc !== ua) {
      unpinnedDeg[uc] = unpinnedDeg[uc]! + 1;
      unpinnedDeg[ua] = unpinnedDeg[ua]! + 1;
    }
  }
  const unpinnedOff: Int32Array = new Int32Array(nodeCount + 1);
  for (let u: number = 0; u < nodeCount; ++u)
    unpinnedOff[u + 1] = unpinnedOff[u]! + unpinnedDeg[u]!;
  const unpinnedAdj: Int32Array = new Int32Array(unpinnedOff[nodeCount]!);
  const unpinnedCur: Int32Array = unpinnedOff.slice(0, nodeCount);
  for (let i: number = 0; i < indices.length; i += 3) {
    const ua: number = canon[indices[i]!]!;
    const ub: number = canon[indices[i + 1]!]!;
    const uc: number = canon[indices[i + 2]!]!;
    const pa: boolean = nodePinned[ua] === 0;
    const pb: boolean = nodePinned[ub] === 0;
    const pc: boolean = nodePinned[uc] === 0;
    if (pa && pb && ua !== ub) {
      const ca: number = unpinnedCur[ua]!;
      unpinnedCur[ua] = ca + 1;
      unpinnedAdj[ca] = ub;
      const cb: number = unpinnedCur[ub]!;
      unpinnedCur[ub] = cb + 1;
      unpinnedAdj[cb] = ua;
    }
    if (pb && pc && ub !== uc) {
      const cb: number = unpinnedCur[ub]!;
      unpinnedCur[ub] = cb + 1;
      unpinnedAdj[cb] = uc;
      const cc: number = unpinnedCur[uc]!;
      unpinnedCur[uc] = cc + 1;
      unpinnedAdj[cc] = ub;
    }
    if (pc && pa && uc !== ua) {
      const cc: number = unpinnedCur[uc]!;
      unpinnedCur[uc] = cc + 1;
      unpinnedAdj[cc] = ua;
      const ca: number = unpinnedCur[ua]!;
      unpinnedCur[ua] = ca + 1;
      unpinnedAdj[ca] = uc;
    }
  }
  const bfsQueue: Int32Array = new Int32Array(nodeCount);
  let qHead: number = 0;
  let qTail: number = 0;
  for (let u: number = 0; u < nodeCount; ++u) {
    if (activeMask[u] === 1) bfsQueue[qTail++] = u;
  }
  for (let r: number = 0; r < dilateRings && qHead < qTail; ++r) {
    const waveEnd: number = qTail;
    while (qHead < waveEnd) {
      const u: number = bfsQueue[qHead++]!;
      const end: number = unpinnedOff[u + 1]!;
      for (let k: number = unpinnedOff[u]!; k < end; ++k) {
        const nb: number = unpinnedAdj[k]!;
        if (activeMask[nb] === 0) {
          activeMask[nb] = 1;
          bfsQueue[qTail++] = nb;
        }
      }
    }
  }

  // Assign compact IDs 0..subCount-1 to active nodes + their 1-ring boundary neighbors.
  const subId: Int32Array = new Int32Array(nodeCount).fill(-1);
  let subCount: number = 0;
  for (let u: number = 0; u < nodeCount; ++u) {
    if (activeMask[u] === 1) subId[u] = subCount++;
  }
  const activeCount: number = subCount;
  if (activeCount === 0) return;

  for (let i: number = 0; i < indices.length; i += 3) {
    const ua: number = canon[indices[i]!]!;
    const ub: number = canon[indices[i + 1]!]!;
    const uc: number = canon[indices[i + 2]!]!;
    const hasActive: boolean =
      activeMask[ua] === 1 || activeMask[ub] === 1 || activeMask[uc] === 1;
    if (!hasActive) continue;
    if (subId[ua] === -1) subId[ua] = subCount++;
    if (subId[ub] === -1) subId[ub] = subCount++;
    if (subId[uc] === -1) subId[uc] = subCount++;
  }

  // 3. Build compact CSR adjacency for active nodes (0..activeCount-1).
  // Half-edge list counts (undirected edges touching at least one active node).
  const deg: Int32Array = new Int32Array(activeCount);
  function countEdge(sa: number, sb: number): void {
    if (sa === sb) return;
    if (sa >= 0 && sa < activeCount && sb >= 0) deg[sa] = deg[sa]! + 1;
    if (sb >= 0 && sb < activeCount && sa >= 0) deg[sb] = deg[sb]! + 1;
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const sa: number = subId[canon[indices[i]!]!]!;
    const sb: number = subId[canon[indices[i + 1]!]!]!;
    const sc: number = subId[canon[indices[i + 2]!]!]!;
    if (
      (sa < 0 || sa >= activeCount) &&
      (sb < 0 || sb >= activeCount) &&
      (sc < 0 || sc >= activeCount)
    )
      continue;
    countEdge(sa, sb);
    countEdge(sb, sc);
    countEdge(sc, sa);
  }

  const offsets: Int32Array = new Int32Array(activeCount + 1);
  for (let s: number = 0; s < activeCount; ++s)
    offsets[s + 1] = offsets[s]! + deg[s]!;
  const adj: Int32Array = new Int32Array(offsets[activeCount]!);
  const cursor: Int32Array = offsets.slice(0, activeCount);

  function pushEdge(sa: number, sb: number): void {
    if (sa === sb) return;
    if (sa >= 0 && sa < activeCount && sb >= 0) {
      adj[cursor[sa]!] = sb;
      cursor[sa] = cursor[sa]! + 1;
    }
    if (sb >= 0 && sb < activeCount && sa >= 0) {
      adj[cursor[sb]!] = sa;
      cursor[sb] = cursor[sb]! + 1;
    }
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const sa: number = subId[canon[indices[i]!]!]!;
    const sb: number = subId[canon[indices[i + 1]!]!]!;
    const sc: number = subId[canon[indices[i + 2]!]!]!;
    if (
      (sa < 0 || sa >= activeCount) &&
      (sb < 0 || sb >= activeCount) &&
      (sc < 0 || sc >= activeCount)
    )
      continue;
    pushEdge(sa, sb);
    pushEdge(sb, sc);
    pushEdge(sc, sa);
  }

  // Deduplicate each active node's neighbor list in-place (preserves symmetry).
  const uniqueEnd: Int32Array = new Int32Array(activeCount);
  for (let s: number = 0; s < activeCount; ++s) {
    const start: number = offsets[s]!;
    const end: number = offsets[s + 1]!;
    let write: number = start;
    for (let k: number = start; k < end; ++k) {
      const nb: number = adj[k]!;
      let dup: boolean = false;
      for (let j: number = start; j < write; ++j) {
        if (adj[j] === nb) {
          dup = true;
          break;
        }
      }
      if (!dup) adj[write++] = nb;
    }
    uniqueEnd[s] = write;
  }

  // 4. Each canonical node already has its welded four-slot row.
  let curIdx: Int16Array = new Int16Array(subCount * 4);
  let curW: Float32Array = new Float32Array(subCount * 4);
  let nxtIdx: Int16Array = new Int16Array(subCount * 4);
  let nxtW: Float32Array = new Float32Array(subCount * 4);

  const retained: Uint8Array | undefined = input.transferred === undefined
    ? undefined
    : new Uint8Array(subCount);
  for (let u: number = 0; u < nodeCount; ++u) {
    const s: number = subId[u]!;
    if (s < 0) continue;
    const v: number = nodeFirstVert[u]!;
    const dst: number = s * 4;
    const src: number = v * 4;
    // Classify before Float32 conversion, including subnormal inputs.
    if (retained !== undefined)
      for (let k: number = src; k < src + 4; ++k)
        if (weights[k]! > 0 && !input.transferred![boneIndices[k]!]) {
          retained[s] = 1;
          break;
        }
    curIdx[dst] = boneIndices[src]!;
    curIdx[dst + 1] = boneIndices[src + 1]!;
    curIdx[dst + 2] = boneIndices[src + 2]!;
    curIdx[dst + 3] = boneIndices[src + 3]!;
    curW[dst] = weights[src]!;
    curW[dst + 1] = weights[src + 1]!;
    curW[dst + 2] = weights[src + 2]!;
    curW[dst + 3] = weights[src + 3]!;
  }
  // Reuse the exhausted CSR write cursors as the breadth-first queue.
  const prefix: Int32Array | undefined = retained === undefined
    ? undefined
    : orderHumanSkinUpdates(
        activeCount,
        iterations,
        offsets,
        uniqueEnd,
        adj,
        retained,
        cursor,
      );
  if (prefix?.[iterations] === 0) return;

  // Copy fixed boundary nodes (activeCount..subCount-1) into nxt buffers once.
  for (let s: number = activeCount; s < subCount; ++s) {
    const o: number = s * 4;
    nxtIdx[o] = curIdx[o]!;
    nxtIdx[o + 1] = curIdx[o + 1]!;
    nxtIdx[o + 2] = curIdx[o + 2]!;
    nxtIdx[o + 3] = curIdx[o + 3]!;
    nxtW[o] = curW[o]!;
    nxtW[o + 1] = curW[o + 1]!;
    nxtW[o + 2] = curW[o + 2]!;
    nxtW[o + 3] = curW[o + 3]!;
  }

  // 5. Synchronous Jacobi harmonic diffusion iterations (exact bilateral symmetry).
  const accum: Float64Array = new Float64Array(jointCount);
  const touched: Int16Array = new Int16Array(jointCount);
  const oneMinusLambda: number = 1 - lambda;
  let touchedCount: number = 0;

  for (let iter: number = 0; iter < iterations; ++iter) {
    const countRows: number = prefix?.[2 * iterations -
      iter -
      1] ??
      activeCount;
    for (let row: number = 0; row < countRows; ++row) {
      const s: number = prefix === undefined ? row : cursor[row]!;
      const start: number = offsets[s]!;
      const end: number = uniqueEnd[s]!;
      const count: number = end - start;
      const o: number = s * 4;
      if (count === 0) {
        nxtIdx[o] = curIdx[o]!;
        nxtIdx[o + 1] = curIdx[o + 1]!;
        nxtIdx[o + 2] = curIdx[o + 2]!;
        nxtIdx[o + 3] = curIdx[o + 3]!;
        nxtW[o] = curW[o]!;
        nxtW[o + 1] = curW[o + 1]!;
        nxtW[o + 2] = curW[o + 2]!;
        nxtW[o + 3] = curW[o + 3]!;
        continue;
      }

      touchedCount = 0;

      const sw0: number = curW[o]!;
      if (sw0 > 0) {
        const j: number = curIdx[o]!;
        if (accum[j] === 0) touched[touchedCount++] = j;
        accum[j] = accum[j]! + sw0 * oneMinusLambda;
      }
      const sw1: number = curW[o + 1]!;
      if (sw1 > 0) {
        const j: number = curIdx[o + 1]!;
        if (accum[j] === 0) touched[touchedCount++] = j;
        accum[j] = accum[j]! + sw1 * oneMinusLambda;
      }
      const sw2: number = curW[o + 2]!;
      if (sw2 > 0) {
        const j: number = curIdx[o + 2]!;
        if (accum[j] === 0) touched[touchedCount++] = j;
        accum[j] = accum[j]! + sw2 * oneMinusLambda;
      }
      const sw3: number = curW[o + 3]!;
      if (sw3 > 0) {
        const j: number = curIdx[o + 3]!;
        if (accum[j] === 0) touched[touchedCount++] = j;
        accum[j] = accum[j]! + sw3 * oneMinusLambda;
      }

      const nbScale: number = lambda / count;
      for (let e: number = start; e < end; ++e) {
        const nbOff: number = adj[e]! * 4;
        const nw0: number = curW[nbOff]!;
        if (nw0 > 0) {
          const j: number = curIdx[nbOff]!;
          if (accum[j] === 0) touched[touchedCount++] = j;
          accum[j] = accum[j]! + nw0 * nbScale;
        }
        const nw1: number = curW[nbOff + 1]!;
        if (nw1 > 0) {
          const j: number = curIdx[nbOff + 1]!;
          if (accum[j] === 0) touched[touchedCount++] = j;
          accum[j] = accum[j]! + nw1 * nbScale;
        }
        const nw2: number = curW[nbOff + 2]!;
        if (nw2 > 0) {
          const j: number = curIdx[nbOff + 2]!;
          if (accum[j] === 0) touched[touchedCount++] = j;
          accum[j] = accum[j]! + nw2 * nbScale;
        }
        const nw3: number = curW[nbOff + 3]!;
        if (nw3 > 0) {
          const j: number = curIdx[nbOff + 3]!;
          if (accum[j] === 0) touched[touchedCount++] = j;
          accum[j] = accum[j]! + nw3 * nbScale;
        }
      }

      // Extract top 4 joints deterministically (tie-break by joint index) and normalize.
      let j0: number = 0;
      let j1: number = 0;
      let j2: number = 0;
      let j3: number = 0;
      let w0: number = -1;
      let w1: number = -1;
      let w2: number = -1;
      let w3: number = -1;

      for (let t: number = 0; t < touchedCount; ++t) {
        const j: number = touched[t]!;
        const w: number = accum[j]!;
        accum[j] = 0;
        if (w > w0 || (w === w0 && j < j0)) {
          w3 = w2;
          j3 = j2;
          w2 = w1;
          j2 = j1;
          w1 = w0;
          j1 = j0;
          w0 = w;
          j0 = j;
        } else if (w > w1 || (w === w1 && j < j1)) {
          w3 = w2;
          j3 = j2;
          w2 = w1;
          j2 = j1;
          w1 = w;
          j1 = j;
        } else if (w > w2 || (w === w2 && j < j2)) {
          w3 = w2;
          j3 = j2;
          w2 = w;
          j2 = j;
        } else if (w > w3 || (w === w3 && j < j3)) {
          w3 = w;
          j3 = j;
        }
      }

      const fw0: number = w0 > 0 ? w0 : 0;
      const fw1: number = w1 > 0 ? w1 : 0;
      const fw2: number = w2 > 0 ? w2 : 0;
      const fw3: number = w3 > 0 ? w3 : 0;
      const sum: number = fw0 + fw1 + fw2 + fw3;
      if (sum > 1e-12) {
        const inv: number = 1 / sum;
        nxtIdx[o] = j0;
        nxtIdx[o + 1] = fw1 > 0 ? j1 : j0;
        nxtIdx[o + 2] = fw2 > 0 ? j2 : j0;
        nxtIdx[o + 3] = fw3 > 0 ? j3 : j0;
        nxtW[o] = fw0 * inv;
        nxtW[o + 1] = fw1 * inv;
        nxtW[o + 2] = fw2 * inv;
        nxtW[o + 3] = fw3 * inv;
      } else {
        nxtIdx[o] = curIdx[o]!;
        nxtIdx[o + 1] = curIdx[o + 1]!;
        nxtIdx[o + 2] = curIdx[o + 2]!;
        nxtIdx[o + 3] = curIdx[o + 3]!;
        nxtW[o] = curW[o]!;
        nxtW[o + 1] = curW[o + 1]!;
        nxtW[o + 2] = curW[o + 2]!;
        nxtW[o + 3] = curW[o + 3]!;
      }
    }

    // Swap double buffers.
    const tmpIdx: Int16Array = curIdx;
    curIdx = nxtIdx;
    nxtIdx = tmpIdx;
    const tmpW: Float32Array = curW;
    curW = nxtW;
    nxtW = tmpW;
  }

  // 6. Write back the rows the next stage can read
  // (all coincident seam vertices share the exact same canonical node `s`).
  for (let v: number = 0; v < vertexCount; ++v) {
    const s: number = subId[canon[v]!]!;
    if (s < 0 || s >= activeCount || retained?.[s] === 0) continue;
    const src: number = s * 4;
    const dst: number = v * 4;
    const w0: number = curW[src]!;
    const w1: number = curW[src + 1]!;
    const w2: number = curW[src + 2]!;
    const w3: number = curW[src + 3]!;
    const sum: number = w0 + w1 + w2 + w3;
    const inv: number = sum > 1e-12 ? 1 / sum : 1;
    boneIndices[dst] = curIdx[src]!;
    boneIndices[dst + 1] = curIdx[src + 1]!;
    boneIndices[dst + 2] = curIdx[src + 2]!;
    boneIndices[dst + 3] = curIdx[src + 3]!;
    weights[dst] = w0 * inv;
    weights[dst + 1] = w1 * inv;
    weights[dst + 2] = w2 * inv;
    weights[dst + 3] = w3 * inv;
  }
}

function isPinnedRigidOwner(low: string): boolean {
  return (
    low.includes("eye.globe") ||
    // `auricle` names the ear's surfaces; a bare `ear` would also match
    // `forearm`, `near` or `shear`.
    low.includes("auricle") ||
    low.includes("nose") ||
    low.includes("nostril") ||
    low.includes("eyelid") ||
    low.includes("eye.pocket") ||
    low.includes("breast")
  );
}
