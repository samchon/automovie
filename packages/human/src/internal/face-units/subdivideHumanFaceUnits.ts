import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";

interface IStaticFaceUnitsSubdivision {
  readonly vertexCount: number;
  readonly quads: Int32Array;
  readonly parents: Int32Array;
  readonly stencilStarts: Int32Array;
  readonly stencilSources: Int32Array;
  readonly stencilWeights: Float64Array;
}

const staticSubdivisionCache: WeakMap<
  IHumanFaceUnits,
  Map<number, IStaticFaceUnitsSubdivision>
> = new WeakMap();

/**
 * Subdivide HM08's sampled region by Catmull-Clark, so that a target's shifts
 * read on it vary smoothly across HM08's polygon edges.
 *
 * MakeHuman shows HM08 and its targets through a subdivided proxy, and on
 * HM08's own coarse polygons a shift read bilinearly turns at every edge. A
 * skin many times denser shades each such turn as a crease: beside F1's mouth,
 * 56 % of a smile's sharpest bends lay within half a millimetre of a warped
 * HM08 edge, against 6 % of the skin there. Catmull-Clark's limit surface is
 * smooth except at extraordinary vertices, and each level halves the edges
 * along which the remaining turns lie.
 *
 * The region is every polygon with a vertex outside HM08's oral cavity. An
 * edge with one polygon in it, the region's outer border, the eyes' openings
 * and the mouth's rim, is a boundary: its edge point is its midpoint, a vertex
 * on two such edges takes `(6 P + B1 + B2) / 8` of them and one on more stays
 * put. So a boundary curve depends only on its own vertices, and neither lip
 * nor lid reads the other's polygons. An interior edge point averages its
 * ends and its two face points, and an interior vertex of valence `n` moves to
 * `(Q + 2 R + (n - 3) P) / n` with `Q` its faces' points and `R` its edges'
 * midpoints.
 *
 * Every subdivided vertex is a fixed combination, its stencil, of the region's
 * vertices, and its place is the stencil applied to the warped region. Because
 * the topology and stencil weights depend only on `(units, levels)`, they are
 * assembled in flat CSR typed arrays and cached per immutable `units` object;
 * only `positions` is evaluated per `warped` coordinate buffer.
 *
 * References: E. Catmull and J. Clark, "Recursively generated B-spline
 * surfaces on arbitrary topological meshes", Computer-Aided Design 10(6),
 * 1978; boundary rules after H. Hoppe et al., "Piecewise smooth surface
 * reconstruction", SIGGRAPH 1994.
 *
 * @param units HM08's region.
 * @param warped HM08's region positions after the thin-plate spline, three
 *   per region vertex.
 * @param levels The number of subdivisions.
 * @returns The subdivided region.
 */
export function subdivideHumanFaceUnits(
  units: IHumanFaceUnits,
  warped: Float64Array,
  levels: number,
): IHumanFaceUnitsSubdivision {
  let byLevel: Map<number, IStaticFaceUnitsSubdivision> | undefined =
    staticSubdivisionCache.get(units);
  if (byLevel === undefined) {
    byLevel = new Map();
    staticSubdivisionCache.set(units, byLevel);
  }
  let topology: IStaticFaceUnitsSubdivision | undefined = byLevel.get(levels);
  if (topology === undefined) {
    topology = buildStaticFaceUnitsSubdivision(units, levels);
    byLevel.set(levels, topology);
  }
  const {
    vertexCount,
    quads,
    parents,
    stencilStarts,
    stencilSources,
    stencilWeights,
  }: IStaticFaceUnitsSubdivision = topology;
  const positions: Float64Array = new Float64Array(3 * vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const start: number = stencilStarts[v]!;
    const end: number = stencilStarts[v + 1]!;
    const pOff: number = 3 * v;
    let px: number = 0;
    let py: number = 0;
    let pz: number = 0;
    for (let k: number = start; k < end; ++k) {
      const w: number = stencilWeights[k]!;
      const uOff: number = 3 * stencilSources[k]!;
      px += w * warped[uOff]!;
      py += w * warped[uOff + 1]!;
      pz += w * warped[uOff + 2]!;
    }
    positions[pOff] = px;
    positions[pOff + 1] = py;
    positions[pOff + 2] = pz;
  }
  return {
    vertexCount,
    positions,
    quads,
    parents,
    stencilStarts,
    stencilSources,
    stencilWeights,
  };
}

function buildStaticFaceUnitsSubdivision(
  units: IHumanFaceUnits,
  levels: number,
): IStaticFaceUnitsSubdivision {
  const polygonCount: number = units.polygonStarts.length - 1;
  const renumbered: Int32Array = new Int32Array(units.vertexCount).fill(-1);
  let vertexCount: number = 0;
  let faceCount: number = 0;
  let totalCorners: number = 0;

  // Pass 1: validate polygons, renumber sampled region vertices in exact order,
  // and size flat face tables once.
  const initSourcesTmp: Int32Array = new Int32Array(units.vertexCount);
  const initFaceStartsTmp: Int32Array = new Int32Array(polygonCount + 1);
  const initParentsTmp: Int32Array = new Int32Array(polygonCount);
  const initCornersTmp: Int32Array = new Int32Array(units.polygons.length);
  for (let f: number = 0; f < polygonCount; ++f) {
    const start: number = units.polygonStarts[f]!;
    const end: number = units.polygonStarts[f + 1]!;
    const len: number = end - start;
    if (len < 3 || len > 4)
      throw new Error(`HM08 polygon ${f} has ${len} corners`);
    let allOral: boolean = true;
    for (let k: number = start; k < end; ++k) {
      if ((units.flags[units.polygons[k]!]! & 3) === 0) {
        allOral = false;
        break;
      }
    }
    if (allOral) continue;
    for (let k: number = start; k < end; ++k) {
      const u: number = units.polygons[k]!;
      let at: number = renumbered[u]!;
      if (at === -1) {
        at = vertexCount++;
        renumbered[u] = at;
        initSourcesTmp[at] = u;
      }
      initCornersTmp[totalCorners++] = at;
    }
    initParentsTmp[faceCount] = f;
    ++faceCount;
    initFaceStartsTmp[faceCount] = totalCorners;
  }

  let curStarts: Int32Array = new Int32Array(vertexCount + 1);
  let curSources: Int32Array = new Int32Array(vertexCount);
  let curWeights: Float64Array = new Float64Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    curStarts[v + 1] = v + 1;
    curSources[v] = initSourcesTmp[v]!;
    curWeights[v] = 1;
  }
  let faceStarts: Int32Array = initFaceStartsTmp.slice(0, faceCount + 1);
  let faceCorners: Int32Array = initCornersTmp.slice(0, totalCorners);
  let parents: Int32Array = initParentsTmp.slice(0, faceCount);

  const accumulator: Float64Array = new Float64Array(units.vertexCount);
  const touched: Int32Array = new Int32Array(units.vertexCount);
  let touchedLen: number = 0;

  function accumulateRange(
    sources: Int32Array,
    weights: Float64Array,
    start: number,
    end: number,
    share: number,
  ): void {
    for (let k: number = start; k < end; ++k) {
      const u: number = sources[k]!;
      if (accumulator[u] === 0) touched[touchedLen++] = u;
      accumulator[u] = accumulator[u]! + share * weights[k]!;
    }
  }

  function sortTouched(values: Int32Array, length: number): void {
    for (let i: number = 1; i < length; ++i) {
      const key: number = values[i]!;
      let j: number = i - 1;
      while (j >= 0 && values[j]! > key) {
        values[j + 1] = values[j]!;
        --j;
      }
      values[j + 1] = key;
    }
  }

  for (let level: number = 0; level < levels; ++level) {
    const count: number = vertexCount;
    const fCount: number = faceCount;

    // 1. Face points in flat CSR.
    const fpStarts: Int32Array = new Int32Array(fCount + 1);
    let fpCap: number = Math.max(64, fCount * 8);
    let fpSources: Int32Array = new Int32Array(fpCap);
    let fpWeights: Float64Array = new Float64Array(fpCap);
    let fpLen: number = 0;
    for (let f: number = 0; f < fCount; ++f) {
      const fStart: number = faceStarts[f]!;
      const fEnd: number = faceStarts[f + 1]!;
      const share: number = 1 / (fEnd - fStart);
      for (let q: number = fStart; q < fEnd; ++q) {
        const v: number = faceCorners[q]!;
        accumulateRange(
          curSources,
          curWeights,
          curStarts[v]!,
          curStarts[v + 1]!,
          share,
        );
      }
      if (touchedLen > 1) sortTouched(touched, touchedLen);
      const need: number = fpLen + touchedLen;
      if (need > fpCap) {
        while (fpCap < need) fpCap *= 2;
        const ns: Int32Array = new Int32Array(fpCap);
        ns.set(fpSources.subarray(0, fpLen));
        fpSources = ns;
        const nw: Float64Array = new Float64Array(fpCap);
        nw.set(fpWeights.subarray(0, fpLen));
        fpWeights = nw;
      }
      for (let i: number = 0; i < touchedLen; ++i) {
        const u: number = touched[i]!;
        fpSources[fpLen] = u;
        fpWeights[fpLen] = accumulator[u]!;
        accumulator[u] = 0;
        ++fpLen;
      }
      touchedLen = 0;
      fpStarts[f + 1] = fpLen;
    }

    // 2. Undirected edge table + vertex-to-edge / vertex-to-face incidence in
    // exact traversal order using a flat open-addressed hash table (zero Map boxing).
    const cornerCount: number = faceStarts[fCount]!;
    const maxEdges: number = cornerCount;
    let edgeHashCap: number = 64;
    while (edgeHashCap < maxEdges * 2) edgeHashCap <<= 1;
    const edgeHashMask: number = edgeHashCap - 1;
    const edgeHashSlots: Int32Array = new Int32Array(edgeHashCap).fill(-1);
    const edgeA: Int32Array = new Int32Array(maxEdges);
    const edgeB: Int32Array = new Int32Array(maxEdges);
    const edgeF0: Int32Array = new Int32Array(maxEdges).fill(-1);
    const edgeF1: Int32Array = new Int32Array(maxEdges).fill(-1);
    const edgeFaceCount: Uint8Array = new Uint8Array(maxEdges);
    let edgeCount: number = 0;

    // Store per-vertex incident edges and faces in CSR preserving exact insertion order.
    const vEdgeDeg: Int32Array = new Int32Array(count);
    const vFaceDeg: Int32Array = new Int32Array(count);
    const cornerEdge: Int32Array = new Int32Array(cornerCount);
    for (let f: number = 0; f < fCount; ++f) {
      const fStart: number = faceStarts[f]!;
      const fEnd: number = faceStarts[f + 1]!;
      const len: number = fEnd - fStart;
      for (let q: number = 0; q < len; ++q) {
        const a: number = faceCorners[fStart + q]!;
        const b: number = faceCorners[fStart + ((q + 1) % len)]!;
        vFaceDeg[a] = vFaceDeg[a]! + 1;
        const lo: number = a < b ? a : b;
        const hi: number = a < b ? b : a;
        let slot: number =
          (Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b)) &
          edgeHashMask;
        let e: number = -1;
        for (;;) {
          const existing: number = edgeHashSlots[slot]!;
          if (existing === -1) {
            e = edgeCount++;
            edgeHashSlots[slot] = e;
            edgeA[e] = lo;
            edgeB[e] = hi;
            vEdgeDeg[a] = vEdgeDeg[a]! + 1;
            vEdgeDeg[b] = vEdgeDeg[b]! + 1;
            break;
          }
          if (edgeA[existing] === lo && edgeB[existing] === hi) {
            e = existing;
            break;
          }
          slot = (slot + 1) & edgeHashMask;
        }
        cornerEdge[fStart + q] = e;
        const fc: number = edgeFaceCount[e]!;
        if (fc === 0) edgeF0[e] = f;
        else if (fc === 1) edgeF1[e] = f;
        edgeFaceCount[e] = fc + 1;
      }
    }

    const vEdgeStarts: Int32Array = new Int32Array(count + 1);
    const vFaceStarts: Int32Array = new Int32Array(count + 1);
    for (let v: number = 0; v < count; ++v) {
      vEdgeStarts[v + 1] = vEdgeStarts[v]! + vEdgeDeg[v]!;
      vFaceStarts[v + 1] = vFaceStarts[v]! + vFaceDeg[v]!;
    }
    const vEdges: Int32Array = new Int32Array(vEdgeStarts[count]!);
    const vEdgeCur: Int32Array = vEdgeStarts.slice(0, count);
    for (let e: number = 0; e < edgeCount; ++e) {
      const a: number = edgeA[e]!;
      const b: number = edgeB[e]!;
      const pa: number = vEdgeCur[a]!;
      vEdgeCur[a] = pa + 1;
      vEdges[pa] = e;
      const pb: number = vEdgeCur[b]!;
      vEdgeCur[b] = pb + 1;
      vEdges[pb] = e;
    }
    const vFaces: Int32Array = new Int32Array(vFaceStarts[count]!);
    const vFaceCur: Int32Array = vFaceStarts.slice(0, count);
    for (let f: number = 0; f < fCount; ++f) {
      const fStart: number = faceStarts[f]!;
      const fEnd: number = faceStarts[f + 1]!;
      for (let q: number = fStart; q < fEnd; ++q) {
        const a: number = faceCorners[q]!;
        const pf: number = vFaceCur[a]!;
        vFaceCur[a] = pf + 1;
        vFaces[pf] = f;
      }
    }

    // 3. Build next level stencils directly in output order:
    //    [vertexPoints (0..count-1), edgePoints (0..edgeCount-1), facePoints (0..fCount-1)].
    const nextVertexCount: number = count + edgeCount + fCount;
    const nextStarts: Int32Array = new Int32Array(nextVertexCount + 1);
    let nextCap: number = Math.max(256, fpLen * 4);
    let nextSources: Int32Array = new Int32Array(nextCap);
    let nextWeights: Float64Array = new Float64Array(nextCap);
    let nextLen: number = 0;

    function flushTouched(outIndex: number): void {
      if (touchedLen > 1) sortTouched(touched, touchedLen);
      const need: number = nextLen + touchedLen;
      if (need > nextCap) {
        while (nextCap < need) nextCap *= 2;
        const ns: Int32Array = new Int32Array(nextCap);
        ns.set(nextSources.subarray(0, nextLen));
        nextSources = ns;
        const nw: Float64Array = new Float64Array(nextCap);
        nw.set(nextWeights.subarray(0, nextLen));
        nextWeights = nw;
      }
      for (let i: number = 0; i < touchedLen; ++i) {
        const u: number = touched[i]!;
        nextSources[nextLen] = u;
        nextWeights[nextLen] = accumulator[u]!;
        accumulator[u] = 0;
        ++nextLen;
      }
      touchedLen = 0;
      nextStarts[outIndex + 1] = nextLen;
    }

    // 3a. Vertex points.
    for (let v: number = 0; v < count; ++v) {
      const eStart: number = vEdgeStarts[v]!;
      const eEnd: number = vEdgeStarts[v + 1]!;
      let rimCount: number = 0;
      let rim0: number = -1;
      let rim1: number = -1;
      for (let ei: number = eStart; ei < eEnd; ++ei) {
        const e: number = vEdges[ei]!;
        if (edgeFaceCount[e] !== 2) {
          const other: number = edgeA[e] === v ? edgeB[e]! : edgeA[e]!;
          if (rimCount === 0) rim0 = other;
          else if (rimCount === 1) rim1 = other;
          ++rimCount;
        }
      }
      if (rimCount === 2) {
        accumulateRange(
          curSources,
          curWeights,
          curStarts[v]!,
          curStarts[v + 1]!,
          0.75,
        );
        accumulateRange(
          curSources,
          curWeights,
          curStarts[rim0]!,
          curStarts[rim0 + 1]!,
          0.125,
        );
        accumulateRange(
          curSources,
          curWeights,
          curStarts[rim1]!,
          curStarts[rim1 + 1]!,
          0.125,
        );
        flushTouched(v);
      } else if (rimCount > 0) {
        const ownStart: number = curStarts[v]!;
        const ownEnd: number = curStarts[v + 1]!;
        const span: number = ownEnd - ownStart;
        const need: number = nextLen + span;
        if (need > nextCap) {
          while (nextCap < need) nextCap *= 2;
          const ns: Int32Array = new Int32Array(nextCap);
          ns.set(nextSources.subarray(0, nextLen));
          nextSources = ns;
          const nw: Float64Array = new Float64Array(nextCap);
          nw.set(nextWeights.subarray(0, nextLen));
          nextWeights = nw;
        }
        nextSources.set(curSources.subarray(ownStart, ownEnd), nextLen);
        nextWeights.set(curWeights.subarray(ownStart, ownEnd), nextLen);
        nextLen += span;
        nextStarts[v + 1] = nextLen;
      } else {
        const n: number = eEnd - eStart;
        const fStart: number = vFaceStarts[v]!;
        const fEnd: number = vFaceStarts[v + 1]!;
        const m: number = fEnd - fStart;
        accumulateRange(
          curSources,
          curWeights,
          curStarts[v]!,
          curStarts[v + 1]!,
          (n - 2) / n,
        );
        const edgeShare: number = 1 / (n * n);
        for (let ei: number = eStart; ei < eEnd; ++ei) {
          const e: number = vEdges[ei]!;
          const other: number = edgeA[e] === v ? edgeB[e]! : edgeA[e]!;
          accumulateRange(
            curSources,
            curWeights,
            curStarts[other]!,
            curStarts[other + 1]!,
            edgeShare,
          );
        }
        const faceShare: number = 1 / (n * m);
        for (let fi: number = fStart; fi < fEnd; ++fi) {
          const f: number = vFaces[fi]!;
          accumulateRange(
            fpSources,
            fpWeights,
            fpStarts[f]!,
            fpStarts[f + 1]!,
            faceShare,
          );
        }
        flushTouched(v);
      }
    }

    // 3b. Edge points.
    const edgeBase: number = count;
    for (let e: number = 0; e < edgeCount; ++e) {
      const a: number = edgeA[e]!;
      const b: number = edgeB[e]!;
      if (edgeFaceCount[e] !== 2) {
        accumulateRange(
          curSources,
          curWeights,
          curStarts[a]!,
          curStarts[a + 1]!,
          0.5,
        );
        accumulateRange(
          curSources,
          curWeights,
          curStarts[b]!,
          curStarts[b + 1]!,
          0.5,
        );
      } else {
        const f0: number = edgeF0[e]!;
        const f1: number = edgeF1[e]!;
        accumulateRange(
          curSources,
          curWeights,
          curStarts[a]!,
          curStarts[a + 1]!,
          0.25,
        );
        accumulateRange(
          curSources,
          curWeights,
          curStarts[b]!,
          curStarts[b + 1]!,
          0.25,
        );
        accumulateRange(
          fpSources,
          fpWeights,
          fpStarts[f0]!,
          fpStarts[f0 + 1]!,
          0.25,
        );
        accumulateRange(
          fpSources,
          fpWeights,
          fpStarts[f1]!,
          fpStarts[f1 + 1]!,
          0.25,
        );
      }
      flushTouched(edgeBase + e);
    }

    // 3c. Face points (copy prebuilt CSR block directly).
    const faceBase: number = count + edgeCount;
    const totalNeed: number = nextLen + fpLen;
    if (totalNeed > nextCap) {
      while (nextCap < totalNeed) nextCap *= 2;
      const ns: Int32Array = new Int32Array(nextCap);
      ns.set(nextSources.subarray(0, nextLen));
      nextSources = ns;
      const nw: Float64Array = new Float64Array(nextCap);
      nw.set(nextWeights.subarray(0, nextLen));
      nextWeights = nw;
    }
    nextSources.set(fpSources.subarray(0, fpLen), nextLen);
    nextWeights.set(fpWeights.subarray(0, fpLen), nextLen);
    for (let f: number = 0; f < fCount; ++f)
      nextStarts[faceBase + f + 1] = nextLen + fpStarts[f + 1]!;
    nextLen += fpLen;

    // 4. Each polygon of k corners becomes k quads: corner, next edge, face,
    //    previous edge, in the polygon's turning order.
    const nextFaceCount: number = cornerCount;
    const nextFaceStarts: Int32Array = new Int32Array(nextFaceCount + 1);
    const nextFaceCorners: Int32Array = new Int32Array(4 * nextFaceCount);
    const nextParents: Int32Array = new Int32Array(nextFaceCount);
    let nf: number = 0;
    for (let f: number = 0; f < fCount; ++f) {
      const fStart: number = faceStarts[f]!;
      const fEnd: number = faceStarts[f + 1]!;
      const len: number = fEnd - fStart;
      const parent: number = parents[f]!;
      for (let q: number = 0; q < len; ++q) {
        const a: number = faceCorners[fStart + q]!;
        const nextEdge: number = edgeBase + cornerEdge[fStart + q]!;
        const prevEdge: number =
          edgeBase + cornerEdge[fStart + ((q + len - 1) % len)]!;
        const cOff: number = 4 * nf;
        nextFaceCorners[cOff] = a;
        nextFaceCorners[cOff + 1] = nextEdge;
        nextFaceCorners[cOff + 2] = faceBase + f;
        nextFaceCorners[cOff + 3] = prevEdge;
        nextParents[nf] = parent;
        ++nf;
        nextFaceStarts[nf] = 4 * nf;
      }
    }

    vertexCount = nextVertexCount;
    curStarts = nextStarts;
    curSources = nextSources.subarray(0, nextLen);
    curWeights = nextWeights.subarray(0, nextLen);
    faceCount = nextFaceCount;
    faceStarts = nextFaceStarts;
    faceCorners = nextFaceCorners;
    parents = nextParents;
  }

  return {
    vertexCount,
    quads: faceCorners,
    parents,
    stencilStarts: curStarts,
    stencilSources: curSources.slice(),
    stencilWeights: curWeights.slice(),
  };
}
