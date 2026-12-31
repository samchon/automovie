import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import type { ISolidDistanceHit } from "./ISolidDistanceHit";
import { SKETCH_LEAF_TRIANGLES } from "./SKETCH_LEAF_TRIANGLES";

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
  const anchor: number = (seed - firstLeaf) * SKETCH_LEAF_TRIANGLES;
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
    const start: number = (node - firstLeaf) * SKETCH_LEAF_TRIANGLES;
    const end: number = Math.min(start + SKETCH_LEAF_TRIANGLES, solid.triangleCount);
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
