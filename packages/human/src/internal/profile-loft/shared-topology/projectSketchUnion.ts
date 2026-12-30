import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanSection } from "./projectHumanSection";

const LEAF_TRIANGLES: number = 4;
const DISTANCE_TIE: number = 1e-10;

/** Squared distance to a node in the packed triangle tree. */
function blockDistance2(
  bounds: Float64Array,
  i: number,
  x: number,
  y: number,
  z: number,
): number {
  const dx: number = Math.max(0, bounds[i]! - x, x - bounds[i + 1]!);
  const dy: number = Math.max(0, bounds[i + 2]! - y, y - bounds[i + 3]!);
  const dz: number = Math.max(0, bounds[i + 4]! - z, z - bounds[i + 5]!);
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Compact flat-array representation of a closed loft sketch (`nose`, `noseWing`, `columella`,
 * `*Nail`) for signed distance queries and local smooth-union projection.
 */
export interface IPackedSketchSolid {
  /** Keep the full drawing for joins even when only a slab is indexed. */
  readonly sketch: IHumanSkinSketch;
  readonly mirrorX: boolean;
  readonly owner: number;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
  /** Heap-ordered bounding boxes, with the leaves in triangle emission order. */
  readonly bounds: Float64Array;
  readonly firstLeaf: number;
  readonly triangleCount: number;
  /** Original grid coordinates, including rows with collapsed triangles. */
  readonly vx: Float64Array;
  readonly vy: Float64Array;
  readonly vz: Float64Array;
  readonly gridRows: number;
  readonly gridCols: number;
  /** Per-triangle `a` vertex, `e1 = b - a`, `e2 = c - a`, unit outward normal `n` (stride 3). */
  readonly ax: Float64Array;
  readonly ay: Float64Array;
  readonly az: Float64Array;
  readonly e1x: Float64Array;
  readonly e1y: Float64Array;
  readonly e1z: Float64Array;
  readonly e2x: Float64Array;
  readonly e2y: Float64Array;
  readonly e2z: Float64Array;
  readonly nx: Float64Array;
  readonly ny: Float64Array;
  readonly nz: Float64Array;
  /** Mean station & share per triangle for exact chart attribution. */
  readonly triStation: Float64Array;
  readonly triShare: Float64Array;
}

/** Mutable scratch record filled by `evalPackedSolidSD` with zero heap allocations. */
export interface ISolidDistanceHit {
  sd: number;
  dist2: number;
  cx: number;
  cy: number;
  cz: number;
  nx: number;
  ny: number;
  nz: number;
  station: number;
  share: number;
}

/** Create a reusable zero-allocation hit scratch buffer. */
export function createSolidDistanceHit(): ISolidDistanceHit {
  return { sd: Infinity, dist2: Infinity, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, nz: 1, station: 0, share: 0 };
}

/**
 * Pack a closed loft sketch (`rows` + optional `start`/`end` cap centers) into a flat typed-array
 * solid with a packed triangle hierarchy and outward-oriented triangle normals.
 */
export function packClosedSketchSolid(
  sketch: IHumanSkinSketch,
  mirrorX: boolean,
  owner: number,
  capStart: boolean = true,
  capEnd: boolean = true,
): IPackedSketchSolid {
  const rows = sketch.rows;
  const rCount: number = rows.length;
  const cCount: number = rows[0]!.length;
  const places = sketch.places;

  // Compute global center and bounding box + verify winding sign from signed volume.
  let x0: number = Infinity;
  let x1: number = -Infinity;
  let y0: number = Infinity;
  let y1: number = -Infinity;
  let z0: number = Infinity;
  let z1: number = -Infinity;
  const vx: Float64Array = new Float64Array(rCount * cCount);
  const vy: Float64Array = new Float64Array(rCount * cCount);
  const vz: Float64Array = new Float64Array(rCount * cCount);
  let meanX: number = 0;
  let meanY: number = 0;
  let meanZ: number = 0;
  for (let r: number = 0; r < rCount; ++r) {
    const row = rows[r]!;
    for (let c: number = 0; c < cCount; ++c) {
      const p = row[c]!;
      const px: number = mirrorX ? -p[0] : p[0];
      const py: number = p[1];
      const pz: number = p[2];
      const idx: number = r * cCount + c;
      vx[idx] = px;
      vy[idx] = py;
      vz[idx] = pz;
      meanX += px;
      meanY += py;
      meanZ += pz;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      if (pz < z0) z0 = pz;
      if (pz > z1) z1 = pz;
    }
  }
  const totalPts: number = rCount * cCount;
  meanX /= totalPts;
  meanY /= totalPts;
  meanZ /= totalPts;

  const startCap: readonly [number, number, number] = sketch.start
    ? [mirrorX ? -sketch.start[0] : sketch.start[0], sketch.start[1], sketch.start[2]]
    : (() => {
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        for (let c: number = 0; c < cCount; ++c) {
          sx += vx[c]!;
          sy += vy[c]!;
          sz += vz[c]!;
        }
        return [sx / cCount, sy / cCount, sz / cCount] as const;
      })();
  const endCap: readonly [number, number, number] = sketch.end
    ? [mirrorX ? -sketch.end[0] : sketch.end[0], sketch.end[1], sketch.end[2]]
    : (() => {
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        const off: number = (rCount - 1) * cCount;
        for (let c: number = 0; c < cCount; ++c) {
          sx += vx[off + c]!;
          sy += vy[off + c]!;
          sz += vz[off + c]!;
        }
        return [sx / cCount, sy / cCount, sz / cCount] as const;
      })();

  // Determine outward normal orientation from signed volume relative to mean center.
  let volCheck: number = 0;

  // The poles may lie outside the grid, especially on pointed profiles.
  for (const cap of [capStart ? startCap : undefined, capEnd ? endCap : undefined]) {
    if (cap === undefined) continue;
    x0 = Math.min(x0, cap[0]);
    x1 = Math.max(x1, cap[0]);
    y0 = Math.min(y0, cap[1]);
    y1 = Math.max(y1, cap[1]);
    z0 = Math.min(z0, cap[2]);
    z1 = Math.max(z1, cap[2]);
  }
  const maxTris: number = (2 * (rCount - 1) + Number(capStart) + Number(capEnd)) * cCount;
  const ax: Float64Array = new Float64Array(maxTris);
  const ay: Float64Array = new Float64Array(maxTris);
  const az: Float64Array = new Float64Array(maxTris);
  const e1x: Float64Array = new Float64Array(maxTris);
  const e1y: Float64Array = new Float64Array(maxTris);
  const e1z: Float64Array = new Float64Array(maxTris);
  const e2x: Float64Array = new Float64Array(maxTris);
  const e2y: Float64Array = new Float64Array(maxTris);
  const e2z: Float64Array = new Float64Array(maxTris);
  const nx: Float64Array = new Float64Array(maxTris);
  const ny: Float64Array = new Float64Array(maxTris);
  const nz: Float64Array = new Float64Array(maxTris);
  const triStation: Float64Array = new Float64Array(maxTris);
  const triShare: Float64Array = new Float64Array(maxTris);
  let tCount: number = 0;
  const pushTri = (
    p0x: number, p0y: number, p0z: number,
    p1x: number, p1y: number, p1z: number,
    p2x: number, p2y: number, p2z: number,
    st: number, sh: number,
  ): void => {
    const u1x: number = p1x - p0x, u1y: number = p1y - p0y, u1z: number = p1z - p0z;
    const u2x: number = p2x - p0x, u2y: number = p2y - p0y, u2z: number = p2z - p0z;
    const crx: number = u1y * u2z - u1z * u2y;
    const cry: number = u1z * u2x - u1x * u2z;
    const crz: number = u1x * u2y - u1y * u2x;
    const len: number = AutoMovieGeometryMath.hypot(crx, cry, crz);
    if (len <= 1e-12) return;
    volCheck += (p0x - meanX) * crx + (p0y - meanY) * cry + (p0z - meanZ) * crz;
    ax[tCount] = p0x;
    ay[tCount] = p0y;
    az[tCount] = p0z;
    e1x[tCount] = u1x;
    e1y[tCount] = u1y;
    e1z[tCount] = u1z;
    e2x[tCount] = u2x;
    e2y[tCount] = u2y;
    e2z[tCount] = u2z;
    const inv: number = 1 / len;
    nx[tCount] = crx * inv;
    ny[tCount] = cry * inv;
    nz[tCount] = crz * inv;
    triStation[tCount] = st;
    triShare[tCount] = sh;
    ++tCount;
  };

  // Band 0: start cap (only when closed at start!)
  {
    if (capStart) {
      const st0: number = places ? places[0]! : 0;
      for (let c: number = 0; c < cCount; ++c) {
        const cn: number = c + 1 === cCount ? 0 : c + 1;
        pushTri(
          startCap[0], startCap[1], startCap[2],
          vx[cn]!, vy[cn]!, vz[cn]!,
          vx[c]!, vy[c]!, vz[c]!,
          st0,
          (c + 0.5) / cCount,
        );
      }
    }
  }

  // Bands 1..rCount-1: lateral strips
  for (let r: number = 0; r < rCount - 1; ++r) {
    const o0: number = r * cCount;
    const o1: number = (r + 1) * cCount;
    const st: number = places ? 0.5 * (places[r]! + places[r + 1]!) : r + 0.5;
    for (let c: number = 0; c < cCount; ++c) {
      const cn: number = c + 1 === cCount ? 0 : c + 1;
      const sh: number = (c + 0.5) / cCount;
      const a0: number = o0 + c;
      const b0: number = o0 + cn;
      const c0: number = o1 + cn;
      const d0: number = o1 + c;
      pushTri(vx[a0]!, vy[a0]!, vz[a0]!, vx[b0]!, vy[b0]!, vz[b0]!, vx[c0]!, vy[c0]!, vz[c0]!, st, sh);
      pushTri(vx[a0]!, vy[a0]!, vz[a0]!, vx[c0]!, vy[c0]!, vz[c0]!, vx[d0]!, vy[d0]!, vz[d0]!, st, sh);
    }
  }

  // Final band: end cap (only when closed at end!)
  {
    if (capEnd) {
      const off: number = (rCount - 1) * cCount;
      const stE: number = places ? places[rCount - 1]! : rCount - 1;
      for (let c: number = 0; c < cCount; ++c) {
        const cn: number = c + 1 === cCount ? 0 : c + 1;
        pushTri(
          endCap[0], endCap[1], endCap[2],
          vx[off + c]!, vy[off + c]!, vz[off + c]!,
          vx[off + cn]!, vy[off + cn]!, vz[off + cn]!,
          stE,
          (c + 0.5) / cCount,
        );
      }
    }
  }

  // Include both halves of a twisted cell and the poles when deciding
  // the sign. A collapsed first half supplies no orientation by itself.
  if (volCheck < 0) for (let i: number = 0; i < tCount; ++i) {
    [e1x[i], e2x[i]] = [e2x[i]!, e1x[i]!];
    [e1y[i], e2y[i]] = [e2y[i]!, e1y[i]!];
    [e1z[i], e2z[i]] = [e2z[i]!, e1z[i]!];
    nx[i] = -nx[i]!;
    ny[i] = -ny[i]!;
    nz[i] = -nz[i]!;
  }

  // Group only emitted faces. A collapsed quad can contribute zero or one
  // triangle, so column offsets cannot address this stream reliably.
  const leaves: number = Math.ceil(tCount / LEAF_TRIANGLES);
  let firstLeaf: number = 1;
  while (firstLeaf < leaves) firstLeaf *= 2;
  const bounds: Float64Array = new Float64Array(6 * (firstLeaf + leaves));
  for (let node: number = firstLeaf; node < firstLeaf + leaves; ++node) {
    const first: number = (node - firstLeaf) * LEAF_TRIANGLES;
    const end: number = Math.min(tCount, first + LEAF_TRIANGLES);
    const off: number = node * 6;
    for (let axis: number = 0; axis < 3; ++axis) {
      const a = axis === 0 ? ax : axis === 1 ? ay : az;
      const u = axis === 0 ? e1x : axis === 1 ? e1y : e1z;
      const v = axis === 0 ? e2x : axis === 1 ? e2y : e2z;
      let lo: number = Infinity;
      let hi: number = -Infinity;
      for (let i: number = first; i < end; ++i) {
        const p: number = a[i]!;
        lo = Math.min(lo, p, p + u[i]!, p + v[i]!);
        hi = Math.max(hi, p, p + u[i]!, p + v[i]!);
      }
      bounds[off + axis * 2] = lo;
      bounds[off + axis * 2 + 1] = hi;
    }
  }
  for (let node: number = firstLeaf - 1; node > 0; --node) {
    const left: number = node * 12;
    const right: number = left + 6;
    for (let axis: number = 0; axis < 6; axis += 2) {
      const i: number = left + axis;
      const j: number = node * 6 + axis;
      const lo: number = left < bounds.length ? bounds[i]! : Infinity;
      const hi: number = left < bounds.length ? bounds[i + 1]! : -Infinity;
      bounds[j] = right < bounds.length ? Math.min(lo, bounds[i + 6]!) : lo;
      bounds[j + 1] = right < bounds.length ? Math.max(hi, bounds[i + 7]!) : hi;
    }
  }

  return {
    sketch,
    mirrorX,
    owner,
    x0,
    x1,
    y0,
    y1,
    z0,
    z1,
    bounds,
    firstLeaf,
    triangleCount: tCount,
    vx,
    vy,
    vz,
    gridRows: rCount,
    gridCols: cCount,
    ax,
    ay,
    az,
    e1x,
    e1y,
    e1z,
    e2x,
    e2y,
    e2z,
    nx,
    ny,
    nz,
    triStation,
    triShare,
  };
}

/**
 * Evaluate local signed distance to a packed loft (negative inside, positive outside)
 * within `maxDist`, filling `out` with zero heap allocations.
 */
export function evalPackedSolidSD(
  solid: IPackedSketchSolid,
  qx: number,
  qy: number,
  qz: number,
  maxDist: number,
  out: ISolidDistanceHit,
): boolean {
  if (
    solid.triangleCount === 0 ||
    qx < solid.x0 - maxDist ||
    qx > solid.x1 + maxDist ||
    qy < solid.y0 - maxDist ||
    qy > solid.y1 + maxDist ||
    qz < solid.z0 - maxDist ||
    qz > solid.z1 + maxDist
  ) {
    out.sd = maxDist + 1;
    out.dist2 = (maxDist + 1) * (maxDist + 1);
    return false;
  }

  const maxD2: number = maxDist * maxDist;
  let nearest: number = maxD2;
  let bestD2: number = maxD2;
  const bounds = solid.bounds;
  const firstLeaf: number = solid.firstLeaf;
  // A real vertex on a surviving triangle supplies an upper bound only.
  // Neither the nearest row nor the nearest vertex identifies the nearest face.
  let seed: number = 1;
  while (seed < firstLeaf) {
    seed *= 2;
    const left: number = 6 * seed;
    const right: number = left + 6;
    if (
      right < bounds.length &&
      blockDistance2(bounds, right, qx, qy, qz) < blockDistance2(bounds, left, qx, qy, qz)
    ) ++seed;
  }
  const anchor: number = (seed - firstLeaf) * LEAF_TRIANGLES;
  const dx: number = solid.ax[anchor]! - qx;
  const dy: number = solid.ay[anchor]! - qy;
  const dz: number = solid.az[anchor]! - qz;
  const upper: number = dx * dx + dy * dy + dz * dz;
  let cutoff: number = Math.min(bestD2, upper + DISTANCE_TIE) + DISTANCE_TIE;
  let bestCx: number = qx;
  let bestCy: number = qy;
  let bestCz: number = qz;
  let bestNx: number = 0;
  let bestNy: number = 0;
  let bestNz: number = 1;
  let bestDot: number = 1;
  let bestTri: number = -1;

  const ax = solid.ax;
  const ay = solid.ay;
  const az = solid.az;
  const e1x = solid.e1x;
  const e1y = solid.e1y;
  const e1z = solid.e1z;
  const e2x = solid.e2x;
  const e2y = solid.e2y;
  const e2z = solid.e2z;
  const nx = solid.nx;
  const ny = solid.ny;
  const nz = solid.nz;

  // Descend left first to preserve row-major tie and chart ownership.
  // The low bit identifies a right child. Climb past completed subtrees
  // without allocating a query stack.
  let node: number = 1;
  while (node > 0) {
    const off: number = node * 6;
    if (off >= bounds.length || blockDistance2(bounds, off, qx, qy, qz) > cutoff) {
      while (node & 1) node >>= 1;
      if (node > 0) ++node;
      continue;
    }
    if (node < firstLeaf) {
      node *= 2;
      continue;
    }
    const start: number = (node - firstLeaf) * LEAF_TRIANGLES;
    const end: number = Math.min(start + LEAF_TRIANGLES, solid.triangleCount);
    while (node & 1) node >>= 1;
    if (node > 0) ++node;
    for (let i: number = start; i < end; ++i) {
      // Ericson closest-point-on-triangle (exact, branch-minimal).
      const pax: number = ax[i]!;
      const pay: number = ay[i]!;
      const paz: number = az[i]!;
      const abx: number = e1x[i]!;
      const aby: number = e1y[i]!;
      const abz: number = e1z[i]!;
      const acx: number = e2x[i]!;
      const acy: number = e2y[i]!;
      const acz: number = e2z[i]!;
      const apx: number = qx - pax;
      const apy: number = qy - pay;
      const apz: number = qz - paz;

      const d1: number = abx * apx + aby * apy + abz * apz;
      const d2: number = acx * apx + acy * apy + acz * apz;
      let cx: number;
      let cy: number;
      let cz: number;

      if (d1 <= 0 && d2 <= 0) {
        cx = pax;
        cy = pay;
        cz = paz;
      } else {
        const bpx: number = apx - abx;
        const bpy: number = apy - aby;
        const bpz: number = apz - abz;
        const d3: number = abx * bpx + aby * bpy + abz * bpz;
        const d4: number = acx * bpx + acy * bpy + acz * bpz;
        if (d3 >= 0 && d4 <= d3) {
          cx = pax + abx;
          cy = pay + aby;
          cz = paz + abz;
        } else {
          const vc: number = d1 * d4 - d3 * d2;
          if (vc <= 0 && d1 >= 0 && d3 <= 0) {
            const v: number = d1 / (d1 - d3);
            cx = pax + v * abx;
            cy = pay + v * aby;
            cz = paz + v * abz;
          } else {
            const cpx: number = apx - acx;
            const cpy: number = apy - acy;
            const cpz: number = apz - acz;
            const d5: number = abx * cpx + aby * cpy + abz * cpz;
            const d6: number = acx * cpx + acy * cpy + acz * cpz;
            if (d6 >= 0 && d5 <= d6) {
              cx = pax + acx;
              cy = pay + acy;
              cz = paz + acz;
            } else {
              const vb: number = d5 * d2 - d1 * d6;
              if (vb <= 0 && d2 >= 0 && d6 <= 0) {
                const w: number = d2 / (d2 - d6);
                cx = pax + w * acx;
                cy = pay + w * acy;
                cz = paz + w * acz;
              } else {
                const va: number = d3 * d6 - d5 * d4;
                if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
                  const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
                  cx = pax + abx + w * (acx - abx);
                  cy = pay + aby + w * (acy - aby);
                  cz = paz + abz + w * (acz - abz);
                } else {
                  const denom: number = 1 / (va + vb + vc);
                  const v: number = vb * denom;
                  const w: number = vc * denom;
                  cx = pax + v * abx + w * acx;
                  cy = pay + v * aby + w * acy;
                  cz = paz + v * abz + w * acz;
                }
              }
            }
          }
        }
      }

      const ddx: number = qx - cx;
      const ddy: number = qy - cy;
      const ddz: number = qz - cz;
      const dist2: number = ddx * ddx + ddy * ddy + ddz * ddz;
      if (dist2 > maxD2 || dist2 > nearest + DISTANCE_TIE) continue;
      nearest = Math.min(nearest, dist2);
      cutoff = Math.min(upper + DISTANCE_TIE, nearest) + DISTANCE_TIE;
      const dot = ddx * nx[i]! + ddy * ny[i]! + ddz * nz[i]!;
      // The distance, foot and chart always describe the same witness.
      // Keep the most transverse normal inside the original tie budget.
      if (bestTri < 0 || bestD2 > nearest + DISTANCE_TIE || Math.abs(dot) > Math.abs(bestDot)) {
        bestD2 = dist2;
        bestCx = cx;
        bestCy = cy;
        bestCz = cz;
        bestNx = nx[i]!;
        bestNy = ny[i]!;
        bestNz = nz[i]!;
        bestDot = dot;
        bestTri = i;
      }
    }
  }

  if (bestTri < 0) {
    out.sd = maxDist + 1;
    out.dist2 = (maxDist + 1) * (maxDist + 1);
    return false;
  }
  const dist: number = Math.sqrt(bestD2);
  out.dist2 = bestD2;
  out.sd = bestDot < 0 ? -dist : dist;
  out.cx = bestCx;
  out.cy = bestCy;
  out.cz = bestCz;
  out.nx = bestNx;
  out.ny = bestNy;
  out.nz = bestNz;
  out.station = solid.triStation[bestTri]!;
  out.share = solid.triShare[bestTri]!;
  return true;
}

/**
 * C2 cubic polynomial smooth minimum (`smoothUnion`) yielding `-k/6` at equal zero distances
 * (matching `blendLoftReadings.ts` effective blend depth `k/6` for physical join width `k` in mm).
 */
export function smoothUnionSD(a: number, b: number, k: number): number {
  if (k <= 1e-6) return a < b ? a : b;
  const h: number = Math.max(k - Math.abs(a - b), 0) / k;
  return (a < b ? a : b) - (h * h * h * k) / 6;
}

/**
 * Pack a contiguous row slice `[rStart..rEnd]` of a loft sketch into an `IPackedSketchSolid`
 * for sub-millisecond local smooth-union collar projection at body joins (neck, shoulder, hip/groin).
 */
export function packSketchRowSlab(
  sketch: IHumanSkinSketch,
  rStartRaw: number,
  rEndRaw: number,
  mirrorX: boolean,
  owner: number,
): IPackedSketchSolid {
  const totalR: number = sketch.rows.length;
  const r0: number = Math.max(0, Math.min(totalR - 2, Math.floor(rStartRaw)));
  const r1: number = Math.max(r0 + 1, Math.min(totalR - 1, Math.ceil(rEndRaw)));
  const subRows = sketch.rows.slice(r0, r1 + 1);
  const subPlaces = sketch.places ? sketch.places.slice(r0, r1 + 1) : undefined;
  const subSketch: IHumanSkinSketch = {
    rows: subRows,
    detail: sketch.detail,
    half: sketch.half,
    places: subPlaces,
    start: r0 === 0 ? sketch.start : undefined,
    end: r1 === totalR - 1 ? sketch.end : undefined,
  };
  const capStart: boolean = r0 === 0 && sketch.start !== undefined;
  const capEnd: boolean = r1 === totalR - 1 && sketch.end !== undefined;
  return { ...packClosedSketchSolid(subSketch, mirrorX, owner, capStart, capEnd), sketch };
}

/**
 * Project an isolated joining collar in the same ordered drawing as the
 * full skin. A local index may cover a slab. Its open ends and triangle
 * diagonals cannot decide a crossing of the original complete loft.
 */
export function projectCollarOntoSmoothUnion(
  builder: HumanQuadManifoldBuilder,
  vertices: readonly number[],
  normals: { readonly nx: Float64Array; readonly ny: Float64Array; readonly nz: Float64Array },
  solidA: IPackedSketchSolid,
  solidB: IPackedSketchSolid,
  kAB: number,
  maxDispMm: number,
  symmetric: boolean,
  solidC?: IPackedSketchSolid,
  kC: number = 0,
  blendBCFirst: boolean = false,
  reflectTrunk: boolean = false,
): IAutoMovieConstructionDiagnostic[] {
  if (!vertices.length) return [];
  type Node = AutoMovieGeometryLoftAssembly.INode;
  const reflection = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [1, 0, 0] });
  const part = (solid: IPackedSketchSolid, reflect: boolean): Node => ({
    type: "part", name: String(solid.owner), sketch: solid.sketch,
    places: solid.mirrorX !== reflect ? [reflection] : [],
  });
  const union = (a: Node, b: Node, radius: number): Node => ({
    type: "union", children: [a, b], radius,
  });
  const a: Node = part(solidA, reflectTrunk);
  const b: Node = part(solidB, false);
  const tree: Node = !solidC ? union(a, b, kAB)
    : blendBCFirst ? union(a, union(b, part(solidC, false), kC), kAB)
      : union(union(a, b, kAB), part(solidC, false), kC);
  const field = AutoMovieGeometryLoftAssembly.prepareProjection(tree, undefined, "columns");
  const tolerance: number = 1000 * HUMAN_SKIN_ACCURACY / 10;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const paired: Set<number> = new Set();
  for (const v of vertices) {
    if (paired.has(v)) continue;
    const partner: number = builder.getMirror(v);
    const origin: AutoMovieVector3Tuple = builder.getPosition(v);
    const x: number = partner === v ? 0 : normals.nx[v]!;
    const y: number = normals.ny[v]!, z: number = normals.nz[v]!;
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (length === 0) {
      notes.push({ node: "skin", contract: "an outward collar direction", detail: `No normal at vertex ${v}.` });
      continue;
    }
    const axis: AutoMovieVector3Tuple = [x / length, y / length, z / length];
    const section = projectHumanSection(field.project, origin, axis, maxDispMm, tolerance);
    const hit = crossHumanLoft(field, origin, axis, maxDispMm, tolerance, section);
    if (!hit.resolved) notes.push({
      node: "skin", contract: "an exposed collar on the joined loft",
      detail: `Vertex ${v} at (${hit.point.join(", ")}) mm has a residual of ${hit.reading.distance} mm ` +
        `on ${hit.reading.part}, limit ${tolerance} mm, reach ${maxDispMm} mm.`,
    });
    builder.setPosition(v, hit.point);
    if (symmetric && partner >= 0 && partner !== v) {
      builder.setPositionXYZ(partner, -hit.point[0], hit.point[1], hit.point[2]);
      paired.add(partner);
    }
  }
  return notes;
}

