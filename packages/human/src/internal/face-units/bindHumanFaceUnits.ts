import { AutoMovieCoreMath } from "@automovie/core";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsGrid } from "./IHumanFaceUnitsGrid";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { eigenSymmetric3x3 } from "./eigenSymmetric3x3";

/**
 * Bind each face vertex of a prepared skin to HM08's region warped onto it:
 * the vertex takes the degree-one moving least-squares fit, with Renka's
 * QSHEP3D weights, of HM08's subdivided surface (`subdivideHumanFaceUnits`)
 * sampled at 1 mm, evaluated at the vertex's foot on the support's plane.
 *
 * Each subdivided quad is sampled on a grid of its bilinear parameters, fine
 * enough that no two samples lie more than 1 mm apart along an edge; a
 * sample's shift is its quad's interpolation of its corners' shifts. A vertex
 * takes its 32 closest samples, Renka's recommended count, weighted by
 * `((R - d) / (R d))^2` with `d` a sample's distance and `R` the 33rd's. A
 * vertex lying on a sample takes the mean of the samples there, so the
 * subdivided surface bound to itself reproduces its own shifts.
 *
 * Normalized alone, those weights interpolate with zero slope at every sample
 * and steepen between samples, a staircase along the subdivided grid that a
 * dense skin shades as parallel lines wherever a target's shift varies. The
 * fit instead takes a linear function in the support's tangent plane: the
 * plane through the weighted centroid spanned by the weighted covariance's two
 * largest eigenvectors, as PCL fits its MLS plane. In those principal
 * directions `d_k` with weighted variances `l_k`, a sample's share is
 * `w_i / W - w_i (d_k . (c - p)) (d_k . (x_i - c)) / l_k` summed over `k`, `W`
 * the weights' sum, `c` their centroid and `p` the vertex. The shares sum to
 * one and their first moment along the plane vanishes, so every affine shift
 * on the plane is carried exactly to the vertex's foot. The covariance carries
 * the same weights, which vanish at `R`, so the plane turns continuously as a
 * sample enters or leaves the support. A principal direction takes a slope
 * only where QSHEP3D would accept its system: its weighted spread over the
 * support's root mean square distance, times `R`, reaches QSHEP3D's
 * `DTOL = 0.01`; elsewhere, as along a collinear support, the shift stays
 * constant across it. A share can be negative where the foot lies outside its
 * samples, at a fissure's rim or the region's border: the fit then extends
 * the shift linearly.
 *
 * Renka fixes each node's radius so that 32 nodes lie within it. A skin vertex
 * may lie millimetres off HM08's surface after the landmark spline, outside
 * every such radius, so here the radius is taken at the vertex. The 33rd
 * closest distance is continuous in the vertex's place, and a sample's weight
 * vanishes as it reaches that radius, so the binding varies continuously along
 * the skin.
 *
 * MPFB2's `EXTENDED_FACE` binds a proxy vertex to the closest of 20 polygons
 * instead. A proxy is modelled on the base mesh, but a person's face lies 1 to
 * 6 mm off HM08's after the landmarks: the closest polygon then switches
 * between surfaces that face each other, such as the walls of HM08's lid
 * crease, and its choice of corners switches inside a quad, and the carried
 * shifts tore F1's dense skin by up to 5 mm across a half-millimetre edge.
 *
 * A vertex whose samples no target moves stays unbound: every target would
 * leave it still. Each 4.5 mm cell gathers its candidate samples once for
 * every vertex in it, sorted by distance from the cell's centre, and a
 * vertex's scan stops where no farther sample can be among its closest.
 *
 * A vertex's class keeps the fissures closed to the binding, and a quad
 * admits what its region polygon admits. Beside the mouth's slit, a vertex
 * names its lip, and a polygon admits it only with a vertex on that lip's side
 * of the mouth (MPFB2's jaw weight under or at least one half). Beside an eye,
 * a vertex names its lid, and a polygon admits it unless its every lid vertex
 * belongs to the other lid (MPFB2's `orbicularis03` against
 * `orbicularis04`). The lips meet only at the commissures and the lids at the
 * canthi, so no binding crosses a fissure. Away from the fissures a vertex
 * names no side: the skin's and HM08's borders between the jaw's side and the
 * head's need not coincide, and a vertex held to its side of its own border
 * would bind past HM08's and tear from its neighbours.
 *
 * References: R. J. Renka, "Multivariate interpolation of large sets of
 * scattered data", ACM TOMS 14(2), 1988, and its Algorithm 661 (QSHEP3D),
 * read as an algorithm only; D. Levin, "The approximation power of moving
 * least-squares", Math. Comp. 67(224), 1998; P. Lancaster and K. Šalkauskas,
 * "Surfaces generated by moving least squares methods", Math. Comp. 37(155),
 * 1981; Point Cloud Library `3346843ea6` (BSD-3-Clause),
 * `surface/include/pcl/surface/impl/mls.hpp` `MLSResult::computeMLSSurface`;
 * Bullet Physics `d3afe76132` (zlib), `src/LinearMath/btMatrix3x3.h`
 * `diagonalize`; MakeHuman community, MPFB2 `d9648f3257`,
 * `src/mpfb/entities/clothes/vertexmatch.py` (GPL-3, read as an algorithm
 * only).
 *
 * @param units HM08's region.
 * @param subdivision HM08's region warped and subdivided.
 * @param points The skin's positions, metres.
 * @param vertices The skin vertices to bind, ascending.
 * @param classes Per vertex to bind: bit 1 beside the mouth's slit, bit 2 then
 *   on the lower lip's side, bit 4 an upper lid, bit 8 a lower lid.
 * @returns The binding.
 */
export function bindHumanFaceUnits(
  units: IHumanFaceUnits,
  subdivision: IHumanFaceUnitsSubdivision,
  points: ArrayLike<number>,
  vertices: Int32Array,
  classes: Uint8Array,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): IHumanFaceUnitsBinding {
  const tSamples: number = onSubStage === undefined ? 0 : performance.now();
  const SPACING: number = 0.001;
  const NEIGHBOURS: number = 32;
  const TIE: number = 1e-18;
  // QSHEP3D's tolerance for an ill-conditioned least-squares system.
  const DTOL: number = 0.01;

  // The subdivided vertices whose stencils reach a vertex some target moves.
  const movingVertex: Uint8Array = new Uint8Array(units.vertexCount);
  for (const target of units.targets) {
    const indices: Uint16Array = target.indices;
    for (let i: number = 0; i < indices.length; ++i) movingVertex[indices[i]!] = 1;
  }
  const {
    positions: warped,
    quads,
    parents,
    stencilStarts,
    stencilSources,
  } = subdivision;
  const moving: Uint8Array = new Uint8Array(subdivision.vertexCount);
  for (let v: number = 0; v < subdivision.vertexCount; ++v) {
    const end: number = stencilStarts[v + 1]!;
    for (let k: number = stencilStarts[v]!; k < end; ++k) {
      if (movingVertex[stencilSources[k]!] === 1) {
        moving[v] = 1;
        break;
      }
    }
  }

  // Each region polygon's admissions: bit 1 a vertex on the head's side of
  // the mouth, 2 on the jaw's, 4 an upper lid's, 8 a lower lid's.
  const polygonCount: number = units.polygonStarts.length - 1;
  const admissions: Int8Array = new Int8Array(polygonCount).fill(-1);
  const admissionOf = (f: number): number => {
    const known: number = admissions[f]!;
    if (known >= 0) return known;
    let mask: number = 0;
    const end: number = units.polygonStarts[f + 1]!;
    for (let k: number = units.polygonStarts[f]!; k < end; ++k) {
      const v: number = units.polygons[k]!;
      mask |= units.jaw[v]! >= 0.5 ? 2 : 1;
      const ul: number = units.upperLid[v]!;
      const ll: number = units.lowerLid[v]!;
      if (ul > ll) mask |= 4;
      if (ll > ul) mask |= 8;
    }
    admissions[f] = mask;
    return mask;
  };

  // Pre-count samples per subdivided quad so all sample arrays allocate once
  // as flat typed arrays with zero per-quad or per-sample JS array churn.
  const quadCount: number = quads.length / 4;
  const quadSubdivisions: Int32Array = new Int32Array(quadCount);
  let sampleCount: number = 0;
  for (let q: number = 0; q < quadCount; ++q) {
    const qOff: number = 4 * q;
    const q0: number = quads[qOff]!;
    const q1: number = quads[qOff + 1]!;
    const q2: number = quads[qOff + 2]!;
    const q3: number = quads[qOff + 3]!;
    const e0: number = Math.hypot(
      warped[3 * q0]! - warped[3 * q1]!,
      warped[3 * q0 + 1]! - warped[3 * q1 + 1]!,
      warped[3 * q0 + 2]! - warped[3 * q1 + 2]!,
    );
    const e1: number = Math.hypot(
      warped[3 * q1]! - warped[3 * q2]!,
      warped[3 * q1 + 1]! - warped[3 * q2 + 1]!,
      warped[3 * q1 + 2]! - warped[3 * q2 + 2]!,
    );
    const e2: number = Math.hypot(
      warped[3 * q2]! - warped[3 * q3]!,
      warped[3 * q2 + 1]! - warped[3 * q3 + 1]!,
      warped[3 * q2 + 2]! - warped[3 * q3 + 2]!,
    );
    const e3: number = Math.hypot(
      warped[3 * q3]! - warped[3 * q0]!,
      warped[3 * q3 + 1]! - warped[3 * q0 + 1]!,
      warped[3 * q3 + 2]! - warped[3 * q0 + 2]!,
    );
    const edges: number = Math.max(e0, e1, e2, e3);
    const n: number = Math.max(1, Math.ceil(edges / SPACING));
    quadSubdivisions[q] = n;
    sampleCount += (n + 1) * (n + 1);
  }

  const places: Float64Array = new Float64Array(3 * sampleCount);
  const masks: Uint8Array = new Uint8Array(sampleCount);
  const movers: Uint8Array = new Uint8Array(sampleCount);
  const sampleQuad: Int32Array = new Int32Array(sampleCount);
  const sampleI: Uint16Array = new Uint16Array(sampleCount);
  const sampleJ: Uint16Array = new Uint16Array(sampleCount);
  let sOut: number = 0;
  for (let q: number = 0; q < quadCount; ++q) {
    const qOff: number = 4 * q;
    const q0: number = quads[qOff]!;
    const q1: number = quads[qOff + 1]!;
    const q2: number = quads[qOff + 2]!;
    const q3: number = quads[qOff + 3]!;
    const x0: number = warped[3 * q0]!;
    const y0: number = warped[3 * q0 + 1]!;
    const z0: number = warped[3 * q0 + 2]!;
    const x1: number = warped[3 * q1]!;
    const y1: number = warped[3 * q1 + 1]!;
    const z1: number = warped[3 * q1 + 2]!;
    const x2: number = warped[3 * q2]!;
    const y2: number = warped[3 * q2 + 1]!;
    const z2: number = warped[3 * q2 + 2]!;
    const x3: number = warped[3 * q3]!;
    const y3: number = warped[3 * q3 + 1]!;
    const z3: number = warped[3 * q3 + 2]!;
    const m0: boolean = moving[q0] === 1;
    const m1: boolean = moving[q1] === 1;
    const m2: boolean = moving[q2] === 1;
    const m3: boolean = moving[q3] === 1;
    const mask: number = admissionOf(parents[q]!);
    const n: number = quadSubdivisions[q]!;
    if (n > 65535)
      throw new Error(`Subdivided quad ${q} exceeds Uint16 sample grid: ${n}`);
    for (let i: number = 0; i <= n; ++i) {
      const u: number = i / n;
      const omU: number = 1 - u;
      for (let j: number = 0; j <= n; ++j) {
        const v: number = j / n;
        const omV: number = 1 - v;
        const w0: number = omU * omV;
        const w1: number = u * omV;
        const w2: number = u * v;
        const w3: number = omU * v;
        let px: number = 0;
        let py: number = 0;
        let pz: number = 0;
        if (w0 !== 0) {
          px += w0 * x0;
          py += w0 * y0;
          pz += w0 * z0;
        }
        if (w1 !== 0) {
          px += w1 * x1;
          py += w1 * y1;
          pz += w1 * z1;
        }
        if (w2 !== 0) {
          px += w2 * x2;
          py += w2 * y2;
          pz += w2 * z2;
        }
        if (w3 !== 0) {
          px += w3 * x3;
          py += w3 * y3;
          pz += w3 * z3;
        }
        const pOff: number = 3 * sOut;
        places[pOff] = px;
        places[pOff + 1] = py;
        places[pOff + 2] = pz;
        masks[sOut] = mask;
        movers[sOut] =
          (w0 !== 0 && m0) ||
          (w1 !== 0 && m1) ||
          (w2 !== 0 && m2) ||
          (w3 !== 0 && m3)
            ? 1
            : 0;
        sampleQuad[sOut] = q;
        sampleI[sOut] = i;
        sampleJ[sOut] = j;
        ++sOut;
      }
    }
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceBinding",
      subStage: "bindSamples",
      milliseconds: performance.now() - tSamples,
      counts: {
        quads: quadCount,
        samples: sampleCount,
      },
    });
  }
  const track: boolean = onSubStage !== undefined;
  const tQuery: number = track ? performance.now() : 0;
  let poolBuilds: number = 0;
  let poolHits: number = 0;
  let gatherCellsVisited: number = 0;
  let gatherSamplesTested: number = 0;
  let heapUpdates: number = 0;
  let eigenSolves: number = 0;

  // A power of two above every sample's index, so a distance in nanometres
  // times it plus the index stays an exact float64 below 2^53 for any
  // distance under a metre.
  const sampleSpan: number = AutoMovieCoreMath.pow(
    2,
    Math.ceil(Math.log2(sampleCount + 1)),
  );
  if (1e9 * sampleSpan >= AutoMovieCoreMath.pow(2, 53))
    throw new Error(`Too many samples to key: ${sampleCount}`);
  const admitted = (c: number, a: number): boolean => {
    if ((c & 1) !== 0 && (a & ((c & 2) !== 0 ? 2 : 1)) === 0) return false;
    if ((c & 4) !== 0 && (a & 12) === 8) return false;
    if ((c & 8) !== 0 && (a & 12) === 4) return false;
    return true;
  };

  // Per class, bucket admitted samples into non-empty 2 mm surface cells and
  // build a flat preorder BVH for direct single-pass 33-NN traversal with zero
  // full-pool sorts while preserving exact v54 tie-breaking and border support.
  const cell: number = 0.0045;
  const bvhCell: number = 0.002;
  const LEAF_CELL_LIMIT: number = 8;
  const grids: Map<number, IHumanFaceUnitsGrid | null> = new Map();
  const gridOf = (c: number): IHumanFaceUnitsGrid | null => {
    const known: IHumanFaceUnitsGrid | null | undefined = grids.get(c);
    if (known !== undefined) return known;
    const members: Int32Array = new Int32Array(sampleCount);
    let memberCount: number = 0;
    let lo0: number = Infinity;
    let lo1: number = Infinity;
    let lo2: number = Infinity;
    let anyClassMoves: boolean = false;
    for (let s: number = 0; s < sampleCount; ++s) {
      if (!admitted(c, masks[s]!)) continue;
      members[memberCount++] = s;
      if (movers[s] === 1) anyClassMoves = true;
      const sx: number = places[3 * s]!;
      const sy: number = places[3 * s + 1]!;
      const sz: number = places[3 * s + 2]!;
      if (sx < lo0) lo0 = sx;
      if (sy < lo1) lo1 = sy;
      if (sz < lo2) lo2 = sz;
    }
    if (memberCount <= NEIGHBOURS || !anyClassMoves) {
      grids.set(c, null);
      return null;
    }

    let hCap: number = 1024;
    const targetCells: number = Math.max(64, memberCount >> 3);
    while (hCap < targetCells * 2) hCap <<= 1;
    let hMask: number = hCap - 1;
    let hSlots: Int32Array = new Int32Array(hCap).fill(-1);
    let cCap: number = Math.max(64, targetCells);
    let cellIx: Int32Array = new Int32Array(cCap);
    let cellIy: Int32Array = new Int32Array(cCap);
    let cellIz: Int32Array = new Int32Array(cCap);
    let cellCounts: Int32Array = new Int32Array(cCap);
    let cellBounds: Float64Array = new Float64Array(6 * cCap);
    let cellTotal: number = 0;
    const memberCell: Int32Array = new Int32Array(memberCount);

    function hashCell(ix: number, iy: number, iz: number): number {
      return (
        Math.imul(ix, 73856093) ^
        Math.imul(iy, 19349663) ^
        Math.imul(iz, 83492791)
      );
    }
    function growCells(): void {
      const nextCap: number = cCap * 2;
      const nix: Int32Array = new Int32Array(nextCap);
      nix.set(cellIx);
      cellIx = nix;
      const niy: Int32Array = new Int32Array(nextCap);
      niy.set(cellIy);
      cellIy = niy;
      const niz: Int32Array = new Int32Array(nextCap);
      niz.set(cellIz);
      cellIz = niz;
      const nc: Int32Array = new Int32Array(nextCap);
      nc.set(cellCounts);
      cellCounts = nc;
      const nb: Float64Array = new Float64Array(6 * nextCap);
      nb.set(cellBounds);
      cellBounds = nb;
      cCap = nextCap;
    }
    function rehashCells(): void {
      hCap <<= 1;
      hMask = hCap - 1;
      hSlots = new Int32Array(hCap).fill(-1);
      for (let id: number = 0; id < cellTotal; ++id) {
        let slot: number =
          hashCell(cellIx[id]!, cellIy[id]!, cellIz[id]!) & hMask;
        while (hSlots[slot] !== -1) slot = (slot + 1) & hMask;
        hSlots[slot] = id;
      }
    }

    const invBvhCell: number = 1 / bvhCell;
    for (let i: number = 0; i < memberCount; ++i) {
      const s: number = members[i]!;
      const pOff: number = 3 * s;
      const sx: number = places[pOff]!;
      const sy: number = places[pOff + 1]!;
      const sz: number = places[pOff + 2]!;
      const ix: number = Math.floor((sx - lo0) * invBvhCell);
      const iy: number = Math.floor((sy - lo1) * invBvhCell);
      const iz: number = Math.floor((sz - lo2) * invBvhCell);
      if (cellTotal * 2 >= hCap) rehashCells();
      let slot: number = hashCell(ix, iy, iz) & hMask;
      for (;;) {
        const id: number = hSlots[slot]!;
        if (id === -1) {
          const nid: number = cellTotal++;
          if (nid === cCap) growCells();
          cellIx[nid] = ix;
          cellIy[nid] = iy;
          cellIz[nid] = iz;
          cellCounts[nid] = 1;
          const bo: number = 6 * nid;
          cellBounds[bo] = sx;
          cellBounds[bo + 1] = sy;
          cellBounds[bo + 2] = sz;
          cellBounds[bo + 3] = sx;
          cellBounds[bo + 4] = sy;
          cellBounds[bo + 5] = sz;
          hSlots[slot] = nid;
          memberCell[i] = nid;
          break;
        }
        if (cellIx[id] === ix && cellIy[id] === iy && cellIz[id] === iz) {
          cellCounts[id] = cellCounts[id]! + 1;
          const bo: number = 6 * id;
          if (sx < cellBounds[bo]!) cellBounds[bo] = sx;
          if (sy < cellBounds[bo + 1]!) cellBounds[bo + 1] = sy;
          if (sz < cellBounds[bo + 2]!) cellBounds[bo + 2] = sz;
          if (sx > cellBounds[bo + 3]!) cellBounds[bo + 3] = sx;
          if (sy > cellBounds[bo + 4]!) cellBounds[bo + 4] = sy;
          if (sz > cellBounds[bo + 5]!) cellBounds[bo + 5] = sz;
          memberCell[i] = id;
          break;
        }
        slot = (slot + 1) & hMask;
      }
    }
    hSlots = new Int32Array(0);

    const cellStarts: Int32Array = new Int32Array(cellTotal + 1);
    for (let id: number = 0; id < cellTotal; ++id)
      cellStarts[id + 1] = cellStarts[id]! + cellCounts[id]!;
    const cellItems: Int32Array = new Int32Array(memberCount);
    const cellWrite: Int32Array = cellStarts.slice(0, cellTotal);
    for (let i: number = 0; i < memberCount; ++i) {
      const id: number = memberCell[i]!;
      const pos: number = cellWrite[id]!;
      cellWrite[id] = pos + 1;
      cellItems[pos] = members[i]!;
    }

    const cellCentroids: Float64Array = new Float64Array(3 * cellTotal);
    const order: Int32Array = new Int32Array(cellTotal);
    for (let id: number = 0; id < cellTotal; ++id) {
      order[id] = id;
      const bo: number = 6 * id;
      const co: number = 3 * id;
      cellCentroids[co] = 0.5 * (cellBounds[bo]! + cellBounds[bo + 3]!);
      cellCentroids[co + 1] = 0.5 * (cellBounds[bo + 1]! + cellBounds[bo + 4]!);
      cellCentroids[co + 2] = 0.5 * (cellBounds[bo + 2]! + cellBounds[bo + 5]!);
    }

    let nodeCap: number = Math.max(16, cellTotal);
    let nodeLeft: Int32Array = new Int32Array(nodeCap);
    let nodeRight: Int32Array = new Int32Array(nodeCap);
    let nodeStart: Int32Array = new Int32Array(nodeCap);
    let nodeCount: Int32Array = new Int32Array(nodeCap);
    let totalNodes: number = 0;
    function allocNode(): number {
      if (totalNodes === nodeCap) {
        const nextCap: number = nodeCap * 2;
        const nl: Int32Array = new Int32Array(nextCap);
        nl.set(nodeLeft);
        nodeLeft = nl;
        const nr: Int32Array = new Int32Array(nextCap);
        nr.set(nodeRight);
        nodeRight = nr;
        const ns: Int32Array = new Int32Array(nextCap);
        ns.set(nodeStart);
        nodeStart = ns;
        const nc: Int32Array = new Int32Array(nextCap);
        nc.set(nodeCount);
        nodeCount = nc;
        nodeCap = nextCap;
      }
      const id: number = totalNodes++;
      nodeLeft[id] = -1;
      nodeRight[id] = -1;
      return id;
    }

    let bCap: number = 128;
    let bStart: Int32Array = new Int32Array(bCap);
    let bLen: Int32Array = new Int32Array(bCap);
    let bParent: Int32Array = new Int32Array(bCap);
    let bSide: Uint8Array = new Uint8Array(bCap);
    let bTop: number = 1;
    bStart[0] = 0;
    bLen[0] = cellTotal;
    bParent[0] = -1;
    bSide[0] = 0;

    while (bTop > 0) {
      --bTop;
      const startIdx: number = bStart[bTop]!;
      const len: number = bLen[bTop]!;
      const parent: number = bParent[bTop]!;
      const side: number = bSide[bTop]!;
      const id: number = allocNode();
      if (parent >= 0) {
        if (side === 0) nodeLeft[parent] = id;
        else nodeRight[parent] = id;
      }
      if (len <= LEAF_CELL_LIMIT) {
        nodeStart[id] = startIdx;
        nodeCount[id] = len;
        continue;
      }
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      const endIdx: number = startIdx + len;
      for (let i: number = startIdx; i < endIdx; ++i) {
        const co: number = 3 * order[i]!;
        const cx: number = cellCentroids[co]!;
        const cy: number = cellCentroids[co + 1]!;
        const cz: number = cellCentroids[co + 2]!;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cz < minZ) minZ = cz;
        if (cz > maxZ) maxZ = cz;
      }
      const dx: number = maxX - minX;
      const dy: number = maxY - minY;
      const dz: number = maxZ - minZ;
      const axis: number = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2;
      const mid: number =
        axis === 0
          ? 0.5 * (minX + maxX)
          : axis === 1
            ? 0.5 * (minY + maxY)
            : 0.5 * (minZ + maxZ);
      let lo: number = startIdx;
      let hi: number = endIdx - 1;
      while (lo <= hi) {
        if (cellCentroids[3 * order[lo]! + axis]! < mid) {
          ++lo;
        } else {
          const tmp: number = order[lo]!;
          order[lo] = order[hi]!;
          order[hi] = tmp;
          --hi;
        }
      }
      let leftCount: number = lo - startIdx;
      if (leftCount === 0 || leftCount === len) leftCount = len >> 1;
      nodeStart[id] = startIdx;
      nodeCount[id] = 0;
      if (bTop + 2 > bCap) {
        const nextCap: number = bCap * 2;
        const ns: Int32Array = new Int32Array(nextCap);
        ns.set(bStart);
        bStart = ns;
        const nl: Int32Array = new Int32Array(nextCap);
        nl.set(bLen);
        bLen = nl;
        const np: Int32Array = new Int32Array(nextCap);
        np.set(bParent);
        bParent = np;
        const nd: Uint8Array = new Uint8Array(nextCap);
        nd.set(bSide);
        bSide = nd;
        bCap = nextCap;
      }
      bStart[bTop] = startIdx + leftCount;
      bLen[bTop] = len - leftCount;
      bParent[bTop] = id;
      bSide[bTop] = 1;
      ++bTop;
      bStart[bTop] = startIdx;
      bLen[bTop] = leftCount;
      bParent[bTop] = id;
      bSide[bTop] = 0;
      ++bTop;
    }

    const packedSamples: Int32Array = new Int32Array(memberCount);
    const packedPlaces: Float64Array = new Float64Array(3 * memberCount);
    const nodeBounds: Float64Array = new Float64Array(6 * totalNodes);
    const nodeHasMover: Uint8Array = new Uint8Array(totalNodes);
    let packCursor: number = 0;
    for (let id: number = 0; id < totalNodes; ++id) {
      const leafCells: number = nodeCount[id]!;
      if (leafCells === 0) continue;
      const cellRangeStart: number = nodeStart[id]!;
      const sampleRangeStart: number = packCursor;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      let hasMover: number = 0;
      for (let k: number = cellRangeStart; k < cellRangeStart + leafCells; ++k) {
        const cid: number = order[k]!;
        const bo: number = 6 * cid;
        if (cellBounds[bo]! < minX) minX = cellBounds[bo]!;
        if (cellBounds[bo + 1]! < minY) minY = cellBounds[bo + 1]!;
        if (cellBounds[bo + 2]! < minZ) minZ = cellBounds[bo + 2]!;
        if (cellBounds[bo + 3]! > maxX) maxX = cellBounds[bo + 3]!;
        if (cellBounds[bo + 4]! > maxY) maxY = cellBounds[bo + 4]!;
        if (cellBounds[bo + 5]! > maxZ) maxZ = cellBounds[bo + 5]!;
        const cs: number = cellStarts[cid]!;
        const ce: number = cellStarts[cid + 1]!;
        for (let q: number = cs; q < ce; ++q) {
          const s: number = cellItems[q]!;
          if (movers[s] === 1) hasMover = 1;
          packedSamples[packCursor] = s;
          const sOff: number = 3 * s;
          const pOff: number = 3 * packCursor;
          packedPlaces[pOff] = places[sOff]!;
          packedPlaces[pOff + 1] = places[sOff + 1]!;
          packedPlaces[pOff + 2] = places[sOff + 2]!;
          ++packCursor;
        }
      }
      nodeStart[id] = sampleRangeStart;
      nodeCount[id] = packCursor - sampleRangeStart;
      nodeHasMover[id] = hasMover;
      const nbo: number = 6 * id;
      nodeBounds[nbo] = minX;
      nodeBounds[nbo + 1] = minY;
      nodeBounds[nbo + 2] = minZ;
      nodeBounds[nbo + 3] = maxX;
      nodeBounds[nbo + 4] = maxY;
      nodeBounds[nbo + 5] = maxZ;
    }
    for (let id: number = totalNodes - 1; id >= 0; --id) {
      if (nodeCount[id]! > 0) continue;
      const leftId: number = nodeLeft[id]!;
      const rightId: number = nodeRight[id]!;
      nodeHasMover[id] = nodeHasMover[leftId]! | nodeHasMover[rightId]!;
      const nbo: number = 6 * id;
      const lb: number = 6 * leftId;
      const rb: number = 6 * rightId;
      nodeBounds[nbo] =
        nodeBounds[lb]! < nodeBounds[rb]! ? nodeBounds[lb]! : nodeBounds[rb]!;
      nodeBounds[nbo + 1] =
        nodeBounds[lb + 1]! < nodeBounds[rb + 1]!
          ? nodeBounds[lb + 1]!
          : nodeBounds[rb + 1]!;
      nodeBounds[nbo + 2] =
        nodeBounds[lb + 2]! < nodeBounds[rb + 2]!
          ? nodeBounds[lb + 2]!
          : nodeBounds[rb + 2]!;
      nodeBounds[nbo + 3] =
        nodeBounds[lb + 3]! > nodeBounds[rb + 3]!
          ? nodeBounds[lb + 3]!
          : nodeBounds[rb + 3]!;
      nodeBounds[nbo + 4] =
        nodeBounds[lb + 4]! > nodeBounds[rb + 4]!
          ? nodeBounds[lb + 4]!
          : nodeBounds[rb + 4]!;
      nodeBounds[nbo + 5] =
        nodeBounds[lb + 5]! > nodeBounds[rb + 5]!
          ? nodeBounds[lb + 5]!
          : nodeBounds[rb + 5]!;
    }

    const grid: IHumanFaceUnitsGrid = {
      lo: [lo0, lo1, lo2],
      nodeLeft: nodeLeft.subarray(0, totalNodes),
      nodeRight: nodeRight.subarray(0, totalNodes),
      nodeStart: nodeStart.subarray(0, totalNodes),
      nodeCount: nodeCount.subarray(0, totalNodes),
      nodeBounds,
      nodeHasMover,
      samples: packedSamples,
      places: packedPlaces,
      moverCells: new Map(),
    };
    grids.set(c, grid);
    return grid;
  };

  const halfDiagonal: number = (cell * Math.sqrt(3)) / 2;

  let stackNode: Int32Array = new Int32Array(128);
  let stackDist: Float64Array = new Float64Array(128);
  function boxDistSq(
    bounds: Float64Array,
    nodeId: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const bo: number = 6 * nodeId;
    let d2: number = 0;
    const lx: number = bounds[bo]!;
    const hx: number = bounds[bo + 3]!;
    if (px < lx) {
      const dx: number = lx - px;
      d2 += dx * dx;
    } else if (px > hx) {
      const dx: number = px - hx;
      d2 += dx * dx;
    }
    const ly: number = bounds[bo + 1]!;
    const hy: number = bounds[bo + 4]!;
    if (py < ly) {
      const dy: number = ly - py;
      d2 += dy * dy;
    } else if (py > hy) {
      const dy: number = py - hy;
      d2 += dy * dy;
    }
    const lz: number = bounds[bo + 2]!;
    const hz: number = bounds[bo + 5]!;
    if (pz < lz) {
      const dz: number = lz - pz;
      d2 += dz * dz;
    } else if (pz > hz) {
      const dz: number = pz - hz;
      d2 += dz * dz;
    }
    return d2;
  }

  // Max-heap scratch for direct single-pass 33-NN search (zero full-pool sorting).
  // Tie-breaking at exact equal squared distance uses the 4.5 mm cell-centre
  // nanometre key `Math.floor(d_centre * 1e9) * sampleSpan + s`, computed
  // lazily only when two samples tie at identical squared distance.
  const heapDist: Float64Array = new Float64Array(NEIGHBOURS + 1);
  const heapSample: Int32Array = new Int32Array(NEIGHBOURS + 1);
  const heapKey: Float64Array = new Float64Array(NEIGHBOURS + 1);
  const centreHeap: Float64Array = new Float64Array(NEIGHBOURS + 1);

  function cellTieKey(s: number, cx: number, cy: number, cz: number): number {
    const sOff: number = 3 * s;
    const d: number = Math.hypot(
      places[sOff]! - cx,
      places[sOff + 1]! - cy,
      places[sOff + 2]! - cz,
    );
    return Math.floor(d * 1e9) * sampleSpan + s;
  }

  function heapWorse(
    da: number,
    sa: number,
    ka: number,
    db: number,
    sb: number,
    kb: number,
    cx: number,
    cy: number,
    cz: number,
  ): boolean {
    if (da !== db) return da > db;
    const keyA: number = ka >= 0 ? ka : cellTieKey(sa, cx, cy, cz);
    const keyB: number = kb >= 0 ? kb : cellTieKey(sb, cx, cy, cz);
    return keyA > keyB;
  }

  // Consulted only for static-neighbourhood vertices whose 33 nearest samples
  // all have `movers[s] === 0`, matching the exact 4.5 mm cell-pool `moves`
  // support boundary with an early-exit BVH check (`nodeHasMover` pruning).
  function cellHasMover(
    grid: IHumanFaceUnitsGrid,
    ix: number,
    iy: number,
    iz: number,
    cx: number,
    cy: number,
    cz: number,
  ): boolean {
    const key: number =
      ((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096);
    const cached: boolean | undefined = grid.moverCells.get(key);
    if (cached !== undefined) {
      if (track) ++poolHits;
      return cached;
    }
    if (track) ++poolBuilds;
    const {
      nodeLeft,
      nodeRight,
      nodeStart,
      nodeCount,
      nodeBounds,
      nodeHasMover,
      samples: leafSamples,
      places: leafPlaces,
    }: IHumanFaceUnitsGrid = grid;
    // Pass 1: exact 33rd distance from cell centre.
    let size: number = 0;
    let worstSq: number = Infinity;
    let top: number = 1;
    stackNode[0] = 0;
    stackDist[0] = boxDistSq(nodeBounds, 0, cx, cy, cz);
    while (top > 0) {
      --top;
      if (stackDist[top]! > worstSq) continue;
      const id: number = stackNode[top]!;
      const leafLen: number = nodeCount[id]!;
      if (leafLen > 0) {
        const start: number = nodeStart[id]!;
        const end: number = start + leafLen;
        for (let q: number = start; q < end; ++q) {
          const pOff: number = 3 * q;
          const dx: number = leafPlaces[pOff]! - cx;
          const dy: number = leafPlaces[pOff + 1]! - cy;
          const dz: number = leafPlaces[pOff + 2]! - cz;
          const dSq: number = dx * dx + dy * dy + dz * dz;
          if (size <= NEIGHBOURS) {
            let at: number = size++;
            while (at > 0) {
              const parent: number = (at - 1) >> 1;
              const hp: number = centreHeap[parent]!;
              if (hp >= dSq) break;
              centreHeap[at] = hp;
              at = parent;
            }
            centreHeap[at] = dSq;
            if (size > NEIGHBOURS) worstSq = centreHeap[0]!;
          } else if (dSq < worstSq) {
            let at: number = 0;
            for (;;) {
              const l: number = (at << 1) + 1;
              if (l >= size) break;
              let most: number = l;
              let md: number = centreHeap[l]!;
              const r: number = l + 1;
              if (r < size && centreHeap[r]! > md) {
                most = r;
                md = centreHeap[r]!;
              }
              if (dSq >= md) break;
              centreHeap[at] = md;
              at = most;
            }
            centreHeap[at] = dSq;
            worstSq = centreHeap[0]!;
          }
        }
        continue;
      }
      const left: number = nodeLeft[id]!;
      const right: number = nodeRight[id]!;
      const dl: number = boxDistSq(nodeBounds, left, cx, cy, cz);
      const dr: number = boxDistSq(nodeBounds, right, cx, cy, cz);
      if (top + 2 > stackNode.length) {
        const nextCap: number = stackNode.length * 2;
        const nn: Int32Array = new Int32Array(nextCap);
        nn.set(stackNode);
        stackNode = nn;
        const nd: Float64Array = new Float64Array(nextCap);
        nd.set(stackDist);
        stackDist = nd;
      }
      if (dl <= dr) {
        if (dr <= worstSq) {
          stackNode[top] = right;
          stackDist[top] = dr;
          ++top;
        }
        if (dl <= worstSq) {
          stackNode[top] = left;
          stackDist[top] = dl;
          ++top;
        }
      } else {
        if (dl <= worstSq) {
          stackNode[top] = left;
          stackDist[top] = dl;
          ++top;
        }
        if (dr <= worstSq) {
          stackNode[top] = right;
          stackDist[top] = dr;
          ++top;
        }
      }
    }
    if (size <= NEIGHBOURS) {
      grid.moverCells.set(key, false);
      return false;
    }
    // Pass 2: early-exit search for any moving sample within `r_33 + 2h` of centre.
    const limit: number = Math.sqrt(worstSq) + 2 * halfDiagonal;
    const limitGuardSq: number = (limit + 1e-12) * (limit + 1e-12);
    let foundMover: boolean = false;
    if (nodeHasMover[0] === 1) {
      top = 1;
      stackNode[0] = 0;
      stackDist[0] = boxDistSq(nodeBounds, 0, cx, cy, cz);
      while (top > 0) {
        --top;
        if (stackDist[top]! > limitGuardSq) continue;
        const id: number = stackNode[top]!;
        if (nodeHasMover[id] === 0) continue;
        const leafLen: number = nodeCount[id]!;
        if (leafLen > 0) {
          const start: number = nodeStart[id]!;
          const end: number = start + leafLen;
          for (let q: number = start; q < end; ++q) {
            const s: number = leafSamples[q]!;
            if (movers[s] === 0) continue;
            const pOff: number = 3 * q;
            const dx: number = leafPlaces[pOff]! - cx;
            const dy: number = leafPlaces[pOff + 1]! - cy;
            const dz: number = leafPlaces[pOff + 2]! - cz;
            const dSq: number = dx * dx + dy * dy + dz * dz;
            if (dSq <= limitGuardSq && Math.sqrt(dSq) <= limit) {
              foundMover = true;
              break;
            }
          }
          if (foundMover) break;
          continue;
        }
        const left: number = nodeLeft[id]!;
        const right: number = nodeRight[id]!;
        if (top + 2 > stackNode.length) {
          const nextCap: number = stackNode.length * 2;
          const nn: Int32Array = new Int32Array(nextCap);
          nn.set(stackNode);
          stackNode = nn;
          const nd: Float64Array = new Float64Array(nextCap);
          nd.set(stackDist);
          stackDist = nd;
        }
        if (nodeHasMover[right] === 1) {
          const dr: number = boxDistSq(nodeBounds, right, cx, cy, cz);
          if (dr <= limitGuardSq) {
            stackNode[top] = right;
            stackDist[top] = dr;
            ++top;
          }
        }
        if (nodeHasMover[left] === 1) {
          const dl: number = boxDistSq(nodeBounds, left, cx, cy, cz);
          if (dl <= limitGuardSq) {
            stackNode[top] = left;
            stackDist[top] = dl;
            ++top;
          }
        }
      }
    }
    grid.moverCells.set(key, foundMover);
    return foundMover;
  }

  function findNearest33(
    grid: IHumanFaceUnitsGrid,
    px: number,
    py: number,
    pz: number,
    cx: number,
    cy: number,
    cz: number,
  ): number {
    const {
      nodeLeft,
      nodeRight,
      nodeStart,
      nodeCount,
      nodeBounds,
      samples: leafSamples,
      places: leafPlaces,
    }: IHumanFaceUnitsGrid = grid;
    let size: number = 0;
    let worstSq: number = Infinity;
    let top: number = 1;
    stackNode[0] = 0;
    stackDist[0] = boxDistSq(nodeBounds, 0, px, py, pz);
    while (top > 0) {
      --top;
      if (stackDist[top]! > worstSq) continue;
      const id: number = stackNode[top]!;
      const leafLen: number = nodeCount[id]!;
      if (leafLen > 0) {
        if (track) {
          ++gatherCellsVisited;
          gatherSamplesTested += leafLen;
        }
        const start: number = nodeStart[id]!;
        const end: number = start + leafLen;
        for (let q: number = start; q < end; ++q) {
          const pOff: number = 3 * q;
          const dx: number = leafPlaces[pOff]! - px;
          const dy: number = leafPlaces[pOff + 1]! - py;
          const dz: number = leafPlaces[pOff + 2]! - pz;
          const dSq: number = dx * dx + dy * dy + dz * dz;
          if (size <= NEIGHBOURS) {
            if (track) ++heapUpdates;
            const s: number = leafSamples[q]!;
            let at: number = size++;
            let sk: number = -1;
            while (at > 0) {
              const parent: number = (at - 1) >> 1;
              const pd: number = heapDist[parent]!;
              const ps: number = heapSample[parent]!;
              let pk: number = heapKey[parent]!;
              if (pd === dSq) {
                if (pk < 0) {
                  pk = cellTieKey(ps, cx, cy, cz);
                  heapKey[parent] = pk;
                }
                if (sk < 0) sk = cellTieKey(s, cx, cy, cz);
              }
              if (!heapWorse(dSq, s, sk, pd, ps, pk, cx, cy, cz)) break;
              heapDist[at] = pd;
              heapSample[at] = ps;
              heapKey[at] = pk;
              at = parent;
            }
            heapDist[at] = dSq;
            heapSample[at] = s;
            heapKey[at] = sk;
            if (size > NEIGHBOURS) worstSq = heapDist[0]!;
          } else if (dSq <= worstSq) {
            const s: number = leafSamples[q]!;
            let sk: number = -1;
            if (dSq === worstSq) {
              let wk: number = heapKey[0]!;
              if (wk < 0) {
                wk = cellTieKey(heapSample[0]!, cx, cy, cz);
                heapKey[0] = wk;
              }
              sk = cellTieKey(s, cx, cy, cz);
              if (sk >= wk) continue;
            }
            if (track) ++heapUpdates;
            let at: number = 0;
            for (;;) {
              const l: number = (at << 1) + 1;
              if (l >= size) break;
              let most: number = l;
              let md: number = heapDist[l]!;
              let ms: number = heapSample[l]!;
              let mk: number = heapKey[l]!;
              const r: number = l + 1;
              if (r < size) {
                const rd: number = heapDist[r]!;
                const rs: number = heapSample[r]!;
                let rk: number = heapKey[r]!;
                if (rd === md) {
                  if (mk < 0) {
                    mk = cellTieKey(ms, cx, cy, cz);
                    heapKey[l] = mk;
                  }
                  if (rk < 0) {
                    rk = cellTieKey(rs, cx, cy, cz);
                    heapKey[r] = rk;
                  }
                }
                if (heapWorse(rd, rs, rk, md, ms, mk, cx, cy, cz)) {
                  most = r;
                  md = rd;
                  ms = rs;
                  mk = rk;
                }
              }
              if (dSq === md) {
                if (mk < 0) {
                  mk = cellTieKey(ms, cx, cy, cz);
                  heapKey[most] = mk;
                }
                if (sk < 0) sk = cellTieKey(s, cx, cy, cz);
              }
              if (!heapWorse(md, ms, mk, dSq, s, sk, cx, cy, cz)) break;
              heapDist[at] = md;
              heapSample[at] = ms;
              heapKey[at] = mk;
              at = most;
            }
            heapDist[at] = dSq;
            heapSample[at] = s;
            heapKey[at] = sk;
            worstSq = heapDist[0]!;
          }
        }
        continue;
      }
      const left: number = nodeLeft[id]!;
      const right: number = nodeRight[id]!;
      const dl: number = boxDistSq(nodeBounds, left, px, py, pz);
      const dr: number = boxDistSq(nodeBounds, right, px, py, pz);
      if (top + 2 > stackNode.length) {
        const nextCap: number = stackNode.length * 2;
        const nn: Int32Array = new Int32Array(nextCap);
        nn.set(stackNode);
        stackNode = nn;
        const nd: Float64Array = new Float64Array(nextCap);
        nd.set(stackDist);
        stackDist = nd;
      }
      if (dl <= dr) {
        if (dr <= worstSq) {
          stackNode[top] = right;
          stackDist[top] = dr;
          ++top;
        }
        if (dl <= worstSq) {
          stackNode[top] = left;
          stackDist[top] = dl;
          ++top;
        }
      } else {
        if (dl <= worstSq) {
          stackNode[top] = left;
          stackDist[top] = dl;
          ++top;
        }
        if (dr <= worstSq) {
          stackNode[top] = right;
          stackDist[top] = dr;
          ++top;
        }
      }
    }
    return size;
  }

  const count: number = vertices.length;
  const starts: Int32Array = new Int32Array(count + 1);
  let outCap: number = Math.max(256, count * 16);
  let outSources: Int32Array = new Int32Array(outCap);
  let outWeights: Float64Array = new Float64Array(outCap);
  let outLen: number = 0;

  // The 33 closest samples' squared distances and indices, ascending.
  const near: Float64Array = new Float64Array(NEIGHBOURS + 1);
  const nearest: Int32Array = new Int32Array(NEIGHBOURS + 1);
  const amounts: Float64Array = new Float64Array(subdivision.vertexCount);
  const touchedMark: Uint8Array = new Uint8Array(subdivision.vertexCount);
  const touched: Int32Array = new Int32Array(4 * NEIGHBOURS);
  let touchedCount: number = 0;
  // The closest samples' Renka weights and stencil shares, plus hoisted 3x3 eigensolver output.
  const renka: Float64Array = new Float64Array(NEIGHBOURS);
  const share: Float64Array = new Float64Array(NEIGHBOURS);
  const eigenValues: Float64Array = new Float64Array(3);
  const eigenVectors: Float64Array = new Float64Array(9);

  const add = (s: number, w: number): void => {
    if (w === 0) return;
    const q: number = sampleQuad[s]!;
    const nDiv: number = quadSubdivisions[q]!;
    const u: number = sampleI[s]! / nDiv;
    const omU: number = 1 - u;
    const v: number = sampleJ[s]! / nDiv;
    const omV: number = 1 - v;
    const w0: number = omU * omV;
    const w1: number = u * omV;
    const w2: number = u * v;
    const w3: number = omU * v;
    const qOff: number = 4 * q;
    if (w0 !== 0) {
      const u0: number = quads[qOff]!;
      if (touchedMark[u0] === 0) {
        touchedMark[u0] = 1;
        touched[touchedCount++] = u0;
      }
      amounts[u0] = amounts[u0]! + w * w0;
    }
    if (w1 !== 0) {
      const u1: number = quads[qOff + 1]!;
      if (touchedMark[u1] === 0) {
        touchedMark[u1] = 1;
        touched[touchedCount++] = u1;
      }
      amounts[u1] = amounts[u1]! + w * w1;
    }
    if (w2 !== 0) {
      const u2: number = quads[qOff + 2]!;
      if (touchedMark[u2] === 0) {
        touchedMark[u2] = 1;
        touched[touchedCount++] = u2;
      }
      amounts[u2] = amounts[u2]! + w * w2;
    }
    if (w3 !== 0) {
      const u3: number = quads[qOff + 3]!;
      if (touchedMark[u3] === 0) {
        touchedMark[u3] = 1;
        touched[touchedCount++] = u3;
      }
      amounts[u3] = amounts[u3]! + w * w3;
    }
  };

  for (let n: number = 0; n < count; ++n) {
    starts[n] = outLen;
    const grid: IHumanFaceUnitsGrid | null = gridOf(classes[n]!);
    if (grid === null) continue;
    const v: number = vertices[n]!;
    const pOff: number = 3 * v;
    const px: number = points[pOff]!;
    const py: number = points[pOff + 1]!;
    const pz: number = points[pOff + 2]!;
    const ix: number = Math.floor((px - grid.lo[0]!) / cell);
    const iy: number = Math.floor((py - grid.lo[1]!) / cell);
    const iz: number = Math.floor((pz - grid.lo[2]!) / cell);
    const cellCx: number = grid.lo[0]! + (ix + 0.5) * cell;
    const cellCy: number = grid.lo[1]! + (iy + 0.5) * cell;
    const cellCz: number = grid.lo[2]! + (iz + 0.5) * cell;
    const found: number = findNearest33(
      grid,
      px,
      py,
      pz,
      cellCx,
      cellCy,
      cellCz,
    );
    if (found <= NEIGHBOURS) continue;
    let anyMoving: boolean = false;
    for (let i: number = 0; i < found; ++i) {
      if (movers[heapSample[i]!] === 1) {
        anyMoving = true;
        break;
      }
    }
    if (!anyMoving && !cellHasMover(grid, ix, iy, iz, cellCx, cellCy, cellCz))
      continue;
    // Sort the 33 selected samples ascending by `(dSq, sample)` to match
    // exact v54 accumulation order.
    for (let i: number = 0; i < found; ++i) {
      const d: number = heapDist[i]!;
      const s: number = heapSample[i]!;
      let at: number = i;
      while (
        at > 0 &&
        (near[at - 1]! > d || (near[at - 1] === d && nearest[at - 1]! > s))
      ) {
        near[at] = near[at - 1]!;
        nearest[at] = nearest[at - 1]!;
        --at;
      }
      near[at] = d;
      nearest[at] = s;
    }
    touchedCount = 0;
    if (near[0]! <= TIE) {
      // On HM08's surface: the samples there, all of one shift.
      let on: number = 0;
      while (on < NEIGHBOURS && near[on]! <= TIE) ++on;
      const wOn: number = 1 / on;
      for (let q: number = 0; q < on; ++q) add(nearest[q]!, wOn);
    } else {
      const radius: number = Math.sqrt(near[NEIGHBOURS]!);
      let total: number = 0;
      for (let q: number = 0; q < NEIGHBOURS; ++q) {
        const d: number = Math.sqrt(near[q]!);
        const x: number = Math.max(0, radius - d) / (radius * d);
        const xx: number = x * x;
        renka[q] = xx;
        total += xx;
      }
      if (total > 0) {
        // The weighted centroid and symmetric covariance on 6 scalar registers.
        let cx: number = 0;
        let cy: number = 0;
        let cz: number = 0;
        for (let q: number = 0; q < NEIGHBOURS; ++q) {
          const w: number = renka[q]!;
          const sOff: number = 3 * nearest[q]!;
          cx += (w * places[sOff]!) / total;
          cy += (w * places[sOff + 1]!) / total;
          cz += (w * places[sOff + 2]!) / total;
        }
        let c00: number = 0;
        let c01: number = 0;
        let c02: number = 0;
        let c11: number = 0;
        let c12: number = 0;
        let c22: number = 0;
        for (let q: number = 0; q < NEIGHBOURS; ++q) {
          const w: number = renka[q]!;
          const sOff: number = 3 * nearest[q]!;
          const dx: number = places[sOff]! - cx;
          const dy: number = places[sOff + 1]! - cy;
          const dz: number = places[sOff + 2]! - cz;
          const wx: number = w * dx;
          const wy: number = w * dy;
          const wz: number = w * dz;
          c00 += wx * dx;
          c01 += wx * dy;
          c02 += wx * dz;
          c11 += wy * dy;
          c12 += wy * dz;
          c22 += wz * dz;
          share[q] = w / total;
        }
        // The covariance is positive semidefinite: its largest two eigenpairs
        // span the support's tangent plane.
        if (track) ++eigenSolves;
        eigenSymmetric3x3(
          c00,
          c01,
          c02,
          c11,
          c12,
          c22,
          eigenValues,
          eigenVectors,
          true,
        );
        // QSHEP3D's root mean square distance of the support, its column
        // scale for the linear terms.
        let spread: number = 0;
        for (let q: number = 0; q < NEIGHBOURS; ++q) spread += near[q]!;
        spread = Math.sqrt(spread / NEIGHBOURS);
        const mx: number = cx - px;
        const my: number = cy - py;
        const mz: number = cz - pz;
        for (let k: number = 0; k < 2; ++k) {
          const variance: number = eigenValues[k]!;
          // QSHEP3D accepts a fit whose scaled triangular diagonal, here
          // sqrt(variance) / spread along a principal direction, times the
          // radius reaches DTOL; a direction short of it stays unresolved.
          if ((Math.sqrt(variance) * radius) / spread < DTOL) continue;
          const eOff: number = 3 * k;
          const ax: number = eigenVectors[eOff]!;
          const ay: number = eigenVectors[eOff + 1]!;
          const az: number = eigenVectors[eOff + 2]!;
          // The Shepard stencil's first moment about the foot along `axis`.
          const moment: number = ax * mx + ay * my + az * mz;
          const momentOverVar: number = moment / variance;
          for (let q: number = 0; q < NEIGHBOURS; ++q) {
            const sOff: number = 3 * nearest[q]!;
            const along: number =
              ax * (places[sOff]! - cx) +
              ay * (places[sOff + 1]! - cy) +
              az * (places[sOff + 2]! - cz);
            share[q] = share[q]! - renka[q]! * momentOverVar * along;
          }
        }
        for (let q: number = 0; q < NEIGHBOURS; ++q)
          add(nearest[q]!, share[q]!);
      } else {
        // Every sample as far as the 33rd: the closest ones alike.
        let tied: number = 0;
        const near0: number = near[0]!;
        while (tied < NEIGHBOURS && near[tied] === near0) ++tied;
        const wTied: number = 1 / tied;
        for (let q: number = 0; q < tied; ++q) add(nearest[q]!, wTied);
      }
    }
    if (touchedCount > 1) touched.subarray(0, touchedCount).sort();
    const need: number = outLen + touchedCount;
    if (need > outCap) {
      while (outCap < need) outCap *= 2;
      const nextSources: Int32Array = new Int32Array(outCap);
      nextSources.set(outSources.subarray(0, outLen));
      outSources = nextSources;
      const nextWeights: Float64Array = new Float64Array(outCap);
      nextWeights.set(outWeights.subarray(0, outLen));
      outWeights = nextWeights;
    }
    for (let i: number = 0; i < touchedCount; ++i) {
      const u: number = touched[i]!;
      outSources[outLen] = u;
      outWeights[outLen] = amounts[u]!;
      amounts[u] = 0;
      touchedMark[u] = 0;
      ++outLen;
    }
  }
  starts[count] = outLen;
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceBinding",
      subStage: "bindQuery",
      milliseconds: performance.now() - tQuery,
      counts: {
        vertices: count,
        classGrids: grids.size,
        poolBuilds,
        poolHits,
        gatherCellsVisited,
        gatherSamplesTested,
        heapUpdates,
        eigenSolves,
        outputEntries: outLen,
      },
    });
  }
  return {
    vertices,
    starts,
    sources: outSources.slice(0, outLen),
    weights: outWeights.slice(0, outLen),
  };
}
