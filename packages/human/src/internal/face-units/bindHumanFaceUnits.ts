import { AutoMovieCoreMath } from "@automovie/core";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsGrid } from "./IHumanFaceUnitsGrid";
import type { IHumanFaceUnitsPool } from "./IHumanFaceUnitsPool";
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
  const corners: Int32Array = new Int32Array(4 * sampleCount);
  const shares: Float64Array = new Float64Array(4 * sampleCount);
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
        const cOff: number = 4 * sOut;
        corners[cOff] = q0;
        corners[cOff + 1] = q1;
        corners[cOff + 2] = q2;
        corners[cOff + 3] = q3;
        shares[cOff] = w0;
        shares[cOff + 1] = w1;
        shares[cOff + 2] = w2;
        shares[cOff + 3] = w3;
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
  let poolSortKeys: number = 0;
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

  // Per class, a uniform grid of 4.5 mm cells over the samples it admits, each
  // cell's samples listed contiguously.
  const cell: number = 0.0045;
  const grids: Map<number, IHumanFaceUnitsGrid> = new Map();
  const gridOf = (c: number): IHumanFaceUnitsGrid => {
    const known: IHumanFaceUnitsGrid | undefined = grids.get(c);
    if (known !== undefined) return known;
    const members: Int32Array = new Int32Array(sampleCount);
    let memberCount: number = 0;
    let lo0: number = Infinity;
    let lo1: number = Infinity;
    let lo2: number = Infinity;
    for (let s: number = 0; s < sampleCount; ++s) {
      if (!admitted(c, masks[s]!)) continue;
      members[memberCount++] = s;
      const sx: number = places[3 * s]!;
      const sy: number = places[3 * s + 1]!;
      const sz: number = places[3 * s + 2]!;
      if (sx < lo0) lo0 = sx;
      if (sy < lo1) lo1 = sy;
      if (sz < lo2) lo2 = sz;
    }
    if (memberCount === 0) {
      lo0 = 0;
      lo1 = 0;
      lo2 = 0;
    }
    let dim0: number = 1;
    let dim1: number = 1;
    let dim2: number = 1;
    for (let i: number = 0; i < memberCount; ++i) {
      const s: number = members[i]!;
      const d0: number = Math.floor((places[3 * s]! - lo0) / cell) + 1;
      const d1: number = Math.floor((places[3 * s + 1]! - lo1) / cell) + 1;
      const d2: number = Math.floor((places[3 * s + 2]! - lo2) / cell) + 1;
      if (d0 > dim0) dim0 = d0;
      if (d1 > dim1) dim1 = d1;
      if (d2 > dim2) dim2 = d2;
    }
    const starts: Int32Array = new Int32Array(dim0 * dim1 * dim2 + 1);
    const cellKeys: Int32Array = new Int32Array(memberCount);
    for (let i: number = 0; i < memberCount; ++i) {
      const s: number = members[i]!;
      const k: number =
        (Math.floor((places[3 * s]! - lo0) / cell) * dim1 +
          Math.floor((places[3 * s + 1]! - lo1) / cell)) *
          dim2 +
        Math.floor((places[3 * s + 2]! - lo2) / cell);
      cellKeys[i] = k;
      starts[k + 1] = starts[k + 1]! + 1;
    }
    for (let k: number = 1; k < starts.length; ++k)
      starts[k] = starts[k]! + starts[k - 1]!;
    const items: Int32Array = new Int32Array(memberCount);
    const next: Int32Array = starts.slice(0, -1);
    for (let i: number = 0; i < memberCount; ++i) {
      const k: number = cellKeys[i]!;
      const pos: number = next[k]!;
      next[k] = pos + 1;
      items[pos] = members[i]!;
    }
    const grid: IHumanFaceUnitsGrid = {
      lo: [lo0, lo1, lo2],
      dims: [dim0, dim1, dim2],
      starts,
      items,
      pools: new Map(),
    };
    grids.set(c, grid);
    return grid;
  };

  // A point's 33 closest samples lie within r + 2h of its cell's centre, r
  // the centre's 33rd closest distance and h the cell's half diagonal: the
  // centre's 33 lie within r + h of the point. So each cell gathers that pool
  // once for every point inside it.
  const halfDiagonal: number = (cell * Math.sqrt(3)) / 2;

  // Every admitted sample within r + 2h of `(px, py, pz)`, unsorted into the
  // found buffers, ring by ring of cells, the 33 closest squared distances so
  // far in a max-heap. Returns r + 2h, infinite when the class admits 32
  // samples or fewer. Cells whose AABB lies strictly outside `(bound + 1e-12)^2`
  // are skipped without visiting any sample, and `Math.sqrt` is deferred until
  // pool compaction so rejected samples never pay square roots.
  let foundDistances: Float64Array = new Float64Array(1 << 12);
  let foundSamples: Int32Array = new Int32Array(1 << 12);
  let foundCount: number = 0;
  const heap: Float64Array = new Float64Array(NEIGHBOURS + 1);
  const gather = (
    grid: IHumanFaceUnitsGrid,
    px: number,
    py: number,
    pz: number,
  ): number => {
    const { lo, dims, starts, items } = grid;
    const lo0: number = lo[0]!;
    const lo1: number = lo[1]!;
    const lo2: number = lo[2]!;
    const d0: number = dims[0]!;
    const d1: number = dims[1]!;
    const d2: number = dims[2]!;
    const ci: number = Math.min(d0 - 1, Math.max(0, Math.floor((px - lo0) / cell)));
    const cj: number = Math.min(d1 - 1, Math.max(0, Math.floor((py - lo1) / cell)));
    const ck: number = Math.min(d2 - 1, Math.max(0, Math.floor((pz - lo2) / cell)));
    foundCount = 0;
    let size: number = 0;
    let bound: number = Infinity;
    let boundSq: number = Infinity;

    const visit = (i: number, j: number, k: number): void => {
      if (boundSq < Infinity) {
        const xLo: number = lo0 + i * cell;
        const xHi: number = xLo + cell;
        const dxMin: number = px < xLo ? xLo - px : px > xHi ? px - xHi : 0;
        const yLo: number = lo1 + j * cell;
        const yHi: number = yLo + cell;
        const dyMin: number = py < yLo ? yLo - py : py > yHi ? py - yHi : 0;
        const zLo: number = lo2 + k * cell;
        const zHi: number = zLo + cell;
        const dzMin: number = pz < zLo ? zLo - pz : pz > zHi ? pz - zHi : 0;
        if (dxMin * dxMin + dyMin * dyMin + dzMin * dzMin > boundSq) return;
      }
      if (track) ++gatherCellsVisited;
      const key: number = (i * d1 + j) * d2 + k;
      const end: number = starts[key + 1]!;
      if (track) gatherSamplesTested += end - starts[key]!;
      for (let q: number = starts[key]!; q < end; ++q) {
        const s: number = items[q]!;
        const sOff: number = 3 * s;
        const dx: number = places[sOff]! - px;
        const dy: number = places[sOff + 1]! - py;
        const dz: number = places[sOff + 2]! - pz;
        const dSq: number = dx * dx + dy * dy + dz * dz;
        if (size > NEIGHBOURS && dSq > boundSq) continue;
        if (foundCount === foundDistances.length) {
          const distances: Float64Array = new Float64Array(2 * foundCount);
          const samples: Int32Array = new Int32Array(2 * foundCount);
          distances.set(foundDistances);
          samples.set(foundSamples);
          foundDistances = distances;
          foundSamples = samples;
        }
        foundDistances[foundCount] = dSq;
        foundSamples[foundCount] = s;
        ++foundCount;
        if (size <= NEIGHBOURS) {
          let at: number = size++;
          heap[at] = dSq;
          while (at > 0) {
            const parent: number = (at - 1) >> 1;
            const hp: number = heap[parent]!;
            const ha: number = heap[at]!;
            if (hp >= ha) break;
            heap[parent] = ha;
            heap[at] = hp;
            at = parent;
          }
          if (size > NEIGHBOURS) {
            bound = Math.sqrt(heap[0]!) + 2 * halfDiagonal;
            const guarded: number = bound + 1e-12;
            boundSq = guarded * guarded;
          }
        } else if (dSq < heap[0]!) {
          heap[0] = dSq;
          let at: number = 0;
          for (;;) {
            const l: number = 2 * at + 1;
            const r: number = l + 1;
            let most: number = at;
            if (l < size && heap[l]! > heap[most]!) most = l;
            if (r < size && heap[r]! > heap[most]!) most = r;
            if (most === at) break;
            const hm: number = heap[most]!;
            heap[most] = heap[at]!;
            heap[at] = hm;
            at = most;
          }
          bound = Math.sqrt(heap[0]!) + 2 * halfDiagonal;
          const guarded: number = bound + 1e-12;
          boundSq = guarded * guarded;
        }
      }
    };

    const reach: number = Math.max(d0, d1, d2);
    for (let ring: number = 0; ring <= reach; ++ring) {
      // Every cell not yet searched lies at least (ring - 1) cells away, a
      // point outside the grid farther still.
      if ((ring - 1) * cell > bound) break;
      // The shell of cells `ring` away from the centre, within the grid.
      const iMin: number = Math.max(0, ci - ring);
      const iMax: number = Math.min(d0 - 1, ci + ring);
      const jMin: number = Math.max(0, cj - ring);
      const jMax: number = Math.min(d1 - 1, cj + ring);
      const kMin: number = Math.max(0, ck - ring);
      const kMax: number = Math.min(d2 - 1, ck + ring);
      for (let i: number = iMin; i <= iMax; ++i) {
        const onI: boolean = Math.abs(i - ci) === ring;
        for (let j: number = jMin; j <= jMax; ++j) {
          if (onI || Math.abs(j - cj) === ring) {
            for (let k: number = kMin; k <= kMax; ++k) visit(i, j, k);
          } else {
            if (ck - ring >= 0) visit(i, j, ck - ring);
            if (ring > 0 && ck + ring < d2) visit(i, j, ck + ring);
          }
        }
      }
    }
    return size > NEIGHBOURS ? bound : Infinity;
  };

  const pool = (
    grid: IHumanFaceUnitsGrid,
    px: number,
    py: number,
    pz: number,
  ): IHumanFaceUnitsPool | null => {
    // The cell's integer coordinates, inside the grid or past its edge.
    const ix: number = Math.floor((px - grid.lo[0]!) / cell);
    const iy: number = Math.floor((py - grid.lo[1]!) / cell);
    const iz: number = Math.floor((pz - grid.lo[2]!) / cell);
    const key: number =
      ((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096);
    const known: IHumanFaceUnitsPool | null | undefined = grid.pools.get(key);
    if (known !== undefined) {
      if (track) ++poolHits;
      return known;
    }
    if (track) ++poolBuilds;
    const cx: number = grid.lo[0]! + (ix + 0.5) * cell;
    const cy: number = grid.lo[1]! + (iy + 0.5) * cell;
    const cz: number = grid.lo[2]! + (iz + 0.5) * cell;
    const limit: number = gather(grid, cx, cy, cz);
    const limitGuardSq: number =
      limit < Infinity ? (limit + 1e-12) * (limit + 1e-12) : Infinity;
    let kept: number = 0;
    let moves: boolean = false;
    for (let i: number = 0; i < foundCount; ++i) {
      const dSq: number = foundDistances[i]!;
      if (dSq > limitGuardSq) continue;
      const fd: number = Math.sqrt(dSq);
      if (fd <= limit) {
        const s: number = foundSamples[i]!;
        foundDistances[kept] = fd;
        foundSamples[kept] = s;
        ++kept;
        if (movers[s] === 1) moves = true;
      }
    }
    if (kept <= NEIGHBOURS || !moves) {
      grid.pools.set(key, null);
      return null;
    }
    // Ascending by distance floored to the nanometre, then by sample, as one
    // float64 key each; a floored distance bounds the true one from below.
    const keys: Float64Array = new Float64Array(kept);
    for (let i: number = 0; i < kept; ++i)
      keys[i] = Math.floor(foundDistances[i]! * 1e9) * sampleSpan + foundSamples[i]!;
    if (track) poolSortKeys += kept;
    keys.sort();
    const members: Int32Array = new Int32Array(kept);
    const distances: Float64Array = new Float64Array(kept);
    const local: Float64Array = new Float64Array(3 * kept);
    for (let i: number = 0; i < kept; ++i) {
      const k: number = keys[i]!;
      const sample: number = k % sampleSpan;
      members[i] = sample;
      distances[i] = (k - sample) / sampleSpan / 1e9;
      const sOff: number = 3 * sample;
      const lOff: number = 3 * i;
      local[lOff] = places[sOff]!;
      local[lOff + 1] = places[sOff + 1]!;
      local[lOff + 2] = places[sOff + 2]!;
    }
    const made: IHumanFaceUnitsPool = {
      centre: [cx, cy, cz],
      members,
      distances,
      places: local,
    };
    grid.pools.set(key, made);
    return made;
  };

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
    const base: number = 4 * s;
    for (let q: number = base; q < base + 4; ++q) {
      const sh: number = shares[q]!;
      if (sh === 0) continue;
      const u: number = corners[q]!;
      if (touchedMark[u] === 0) {
        touchedMark[u] = 1;
        touched[touchedCount++] = u;
      }
      amounts[u] = amounts[u]! + w * sh;
    }
  };

  for (let n: number = 0; n < count; ++n) {
    starts[n] = outLen;
    const v: number = vertices[n]!;
    const pOff: number = 3 * v;
    const px: number = points[pOff]!;
    const py: number = points[pOff + 1]!;
    const pz: number = points[pOff + 2]!;
    const candidates: IHumanFaceUnitsPool | null = pool(
      gridOf(classes[n]!),
      px,
      py,
      pz,
    );
    if (candidates === null) continue;
    const { centre, members, distances } = candidates;
    const local: Float64Array = candidates.places;
    // A sample lies at least its distance from the centre less the vertex's,
    // so the scan stops once that bound passes the 33rd closest so far.
    const offset: number = Math.hypot(
      px - centre[0]!,
      py - centre[1]!,
      pz - centre[2]!,
    );
    let kept: number = 0;
    let reach: number = Infinity;
    const memberCount: number = members.length;
    for (let i: number = 0; i < memberCount; ++i) {
      if (distances[i]! - offset > reach) break;
      const s: number = members[i]!;
      const lOff: number = 3 * i;
      const dx: number = local[lOff]! - px;
      const dy: number = local[lOff + 1]! - py;
      const dz: number = local[lOff + 2]! - pz;
      const d: number = dx * dx + dy * dy + dz * dz;
      if (kept === NEIGHBOURS + 1 && d >= near[NEIGHBOURS]!) continue;
      let at: number = kept < NEIGHBOURS ? kept : NEIGHBOURS;
      if (kept <= NEIGHBOURS) ++kept;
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
      if (kept === NEIGHBOURS + 1) reach = Math.sqrt(near[NEIGHBOURS]!);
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
        poolSortKeys,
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
