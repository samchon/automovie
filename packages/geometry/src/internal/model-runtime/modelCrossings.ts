import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";

/** Deterministic non-collinear directions in the plane orthogonal to the segment. */
const OFFSETS: readonly (readonly [number, number])[] = [
  [5, 3],
  [-3, 7],
  [7, -2],
  [-5, -4],
  [11, 4],
  [-7, 5],
  [2, -9],
  [-8, -3],
  [13, -5],
  [-11, 3],
  [4, 13],
  [-9, -7],
  [17, 6],
  [-6, 13],
  [9, -11],
  [-13, -5],
];

// Intersect the closed segment with the displayed triangle set. Exact
// determinant ratios identify a single hit even on shared edges and vertices.
// When the segment lies coplanar with a mesh face (such as an internal seam
// wall between adjacent convex cells or a symmetry plane), a deterministic
// infinitesimal orthogonal shift resolves the crossing count cleanly to one
// side of the seam without double-counting or throwing.
export function modelCrossings(
  parts: readonly IAutoMovieModelPart[],
  mesh: (part: IAutoMovieModelPart) => IAutoMovieMesh,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  if (from.x === to.x && from.y === to.y && from.z === to.z)
    throw new RangeError("Crossings require a nonzero segment");
  // Canonicalize endpoint order so `(from, to)` and `(to, from)` always agree.
  const swap: boolean =
    from.x > to.x ||
    (from.x === to.x &&
      (from.y > to.y || (from.y === to.y && from.z > to.z)));
  const p0: IAutoMovieVector3 = swap ? to : from;
  const p1: IAutoMovieVector3 = swap ? from : to;

  interface IPartTriangles {
    readonly mesh: IAutoMovieMesh;
    readonly size: number;
    readonly wx: Float64Array;
    readonly wy: Float64Array;
    readonly wz: Float64Array;
    readonly ready: Uint8Array;
    readonly at: (point: IAutoMovieVector3) => IAutoMovieVector3;
    readonly scale: IAutoMovieVector3;
    boundsReady: boolean;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  }

  // A part contributes once, even when selected twice. Distinct parts can
  // have coincident faces, so their triangle hits must stay separate.
  const prepared = new Map<string, IPartTriangles>();
  for (const part of parts) {
    if (prepared.has(part.id)) continue;
    const partMesh: IAutoMovieMesh = mesh(part);
    const { translation, rotation, scale } = part.transform ?? identity();
    const size: number =
      partMesh.indices?.length ?? partMesh.positions.length / 3;
    if (!Number.isInteger(size / 3))
      throw new RangeError("Invalid triangle list");
    const vertexCount: number = Math.floor(partMesh.positions.length / 3);
    prepared.set(part.id, {
      mesh: partMesh,
      size,
      wx: new Float64Array(vertexCount),
      wy: new Float64Array(vertexCount),
      wz: new Float64Array(vertexCount),
      ready: new Uint8Array(vertexCount),
      at: preparePoint({ position: translation, rotation }),
      scale,
      boundsReady: false,
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
      minZ: Infinity,
      maxZ: -Infinity,
    });
  }

  const exact: number | null = countCrossings(p0, p1, true);
  if (exact !== null) return exact;

  // Build a deterministic orthonormal basis `(u, v)` perpendicular to `p1 - p0`.
  const dx: number = p1.x - p0.x;
  const dy: number = p1.y - p0.y;
  const dz: number = p1.z - p0.z;
  const dirLen: number = hypotBinary64(dx, dy, dz);
  const nx: number = dx / dirLen;
  const ny: number = dy / dirLen;
  const nz: number = dz / dirLen;
  const anx: number = Math.abs(nx);
  const any: number = Math.abs(ny);
  const anz: number = Math.abs(nz);
  let ux: number;
  let uy: number;
  let uz: number;
  if (anx <= any && anx <= anz) {
    ux = 0;
    uy = nz;
    uz = -ny;
  } else if (any <= anz) {
    ux = -nz;
    uy = 0;
    uz = nx;
  } else {
    ux = ny;
    uy = -nx;
    uz = 0;
  }
  const uLen: number = hypotBinary64(ux, uy, uz);
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;
  const vx: number = ny * uz - nz * uy;
  const vy: number = nz * ux - nx * uz;
  const vz: number = nx * uy - ny * ux;

  // Scale the perpendicular coplanar tie-break strictly by the transverse
  // coordinates and segment length so a large longitudinal translation along
  // the segment axis never pushes the shifted ray off a narrow footprint.
  const segLen: number = hypotBinary64(
    p1.x - p0.x,
    p1.y - p0.y,
    p1.z - p0.z,
  );
  const transScale: number = Math.max(
    Math.abs(ux * p0.x + uy * p0.y + uz * p0.z),
    Math.abs(vx * p0.x + vy * p0.y + vz * p0.z),
    Math.abs(ux * p1.x + uy * p1.y + uz * p1.z),
    Math.abs(vx * p1.x + vy * p1.y + vz * p1.z),
    segLen,
  );
  const eps: number = Math.max(1e-12, 64 * Number.EPSILON * transScale);

  for (const [oa, ob] of OFFSETS) {
    const oLen: number = hypotBinary64(oa, ob);
    const scaleA: number = (eps * oa) / oLen;
    const scaleB: number = (eps * ob) / oLen;
    const ox: number = scaleA * ux + scaleB * vx;
    const oy: number = scaleA * uy + scaleB * vy;
    const oz: number = scaleA * uz + scaleB * vz;
    const shifted: number | null = countCrossings(
      { x: p0.x + ox, y: p0.y + oy, z: p0.z + oz },
      { x: p1.x + ox, y: p1.y + oy, z: p1.z + oz },
      true,
    );
    if (shifted !== null) return shifted;
  }
  return countCrossings(p0, p1, false)!;

  function countCrossings(
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
    rejectCoplanar: boolean,
  ): number | null {
    const sMinX: number = start.x < end.x ? start.x : end.x;
    const sMaxX: number = start.x > end.x ? start.x : end.x;
    const sMinY: number = start.y < end.y ? start.y : end.y;
    const sMaxY: number = start.y > end.y ? start.y : end.y;
    const sMinZ: number = start.z < end.z ? start.z : end.z;
    const sMaxZ: number = start.z > end.z ? start.z : end.z;
    const segDx: number = end.x - start.x;
    const segDy: number = end.y - start.y;
    const segDz: number = end.z - start.z;
    const adx: number = Math.abs(segDx);
    const ady: number = Math.abs(segDy);
    const adz: number = Math.abs(segDz);
    let count: number = 0;
    for (const entry of prepared.values()) {
      if (
        entry.boundsReady &&
        (entry.maxX < sMinX ||
          entry.minX > sMaxX ||
          entry.maxY < sMinY ||
          entry.minY > sMaxY ||
          entry.maxZ < sMinZ ||
          entry.minZ > sMaxZ)
      )
        continue;
      const { positions, indices } = entry.mesh;
      const { size, wx, wy, wz, ready, at, scale } = entry;
      const trackBounds: boolean = !entry.boundsReady;
      let pMinX: number = Infinity;
      let pMaxX: number = -Infinity;
      let pMinY: number = Infinity;
      let pMaxY: number = -Infinity;
      let pMinZ: number = Infinity;
      let pMaxZ: number = -Infinity;
      const hits: Set<string> = new Set();
      for (let i: number = 0; i < size; i += 3) {
        const ja: number = loadVertex(i);
        const jb: number = loadVertex(i + 1);
        const jc: number = loadVertex(i + 2);
        const ax: number = wx[ja]!;
        const ay: number = wy[ja]!;
        const az: number = wz[ja]!;
        const bx: number = wx[jb]!;
        const by: number = wy[jb]!;
        const bz: number = wz[jb]!;
        const cx: number = wx[jc]!;
        const cy: number = wy[jc]!;
        const cz: number = wz[jc]!;
        if (trackBounds) {
          if (ax < pMinX) pMinX = ax;
          if (ax > pMaxX) pMaxX = ax;
          if (bx < pMinX) pMinX = bx;
          if (bx > pMaxX) pMaxX = bx;
          if (cx < pMinX) pMinX = cx;
          if (cx > pMaxX) pMaxX = cx;
          if (ay < pMinY) pMinY = ay;
          if (ay > pMaxY) pMaxY = ay;
          if (by < pMinY) pMinY = by;
          if (by > pMaxY) pMaxY = by;
          if (cy < pMinY) pMinY = cy;
          if (cy > pMaxY) pMaxY = cy;
          if (az < pMinZ) pMinZ = az;
          if (az > pMaxZ) pMaxZ = az;
          if (bz < pMinZ) pMinZ = bz;
          if (bz > pMaxZ) pMaxZ = bz;
          if (cz < pMinZ) pMinZ = cz;
          if (cz > pMaxZ) pMaxZ = cz;
        }
        if (
          (ax < sMinX && bx < sMinX && cx < sMinX) ||
          (ax > sMaxX && bx > sMaxX && cx > sMaxX) ||
          (ay < sMinY && by < sMinY && cy < sMinY) ||
          (ay > sMaxY && by > sMaxY && cy > sMaxY) ||
          (az < sMinZ && bz < sMinZ && cz < sMinZ) ||
          (az > sMaxZ && bz > sMaxZ && cz > sMaxZ)
        )
          continue;

        // Conservative binary64 semi-static filter: reject guaranteed misses
        // without allocating BigInt grids, falling back to exact BigInt on hits,
        // boundary grazes, overflow/underflow, or near-coplanar triangles.
        const ex: number = bx - ax;
        const ey: number = by - ay;
        const ez: number = bz - az;
        const fx: number = cx - ax;
        const fy: number = cy - ay;
        const fz: number = cz - az;
        const aex: number = Math.abs(ex);
        const aey: number = Math.abs(ey);
        const aez: number = Math.abs(ez);
        const afx: number = Math.abs(fx);
        const afy: number = Math.abs(fy);
        const afz: number = Math.abs(fz);
        const dfx: number = segDy * fz - segDz * fy;
        const dfy: number = segDz * fx - segDx * fz;
        const dfz: number = segDx * fy - segDy * fx;
        const adfx: number = ady * afz + adz * afy;
        const adfy: number = adz * afx + adx * afz;
        const adfz: number = adx * afy + ady * afx;
        const permDet: number = aex * adfx + aey * adfy + aez * adfz;
        const detF: number = ex * dfx + ey * dfy + ez * dfz;
        const errDet: number = 64 * Number.EPSILON * permDet + 1e-290;
        if (permDet < 1e290 && Math.abs(detF) > errDet) {
          const signF: number = detF < 0 ? -1 : 1;
          const denHi: number = signF * detF + errDet;
          const sx: number = start.x - ax;
          const sy: number = start.y - ay;
          const sz: number = start.z - az;
          const asx: number = Math.abs(sx);
          const asy: number = Math.abs(sy);
          const asz: number = Math.abs(sz);
          const permU: number = asx * adfx + asy * adfy + asz * adfz;
          const errU: number = 64 * Number.EPSILON * permU + 1e-290;
          const uF: number = signF * (sx * dfx + sy * dfy + sz * dfz);
          if (permU < 1e290 && (uF < -errU || uF > denHi + errU)) continue;
          const dsx: number = segDy * sz - segDz * sy;
          const dsy: number = segDz * sx - segDx * sz;
          const dsz: number = segDx * sy - segDy * sx;
          const permV: number =
            aex * (ady * asz + adz * asy) +
            aey * (adz * asx + adx * asz) +
            aez * (adx * asy + ady * asx);
          const errV: number = 64 * Number.EPSILON * permV + 1e-290;
          const vF: number = signF * (ex * dsx + ey * dsy + ez * dsz);
          if (
            permV < 1e290 &&
            (vF < -errV ||
              (permU < 1e290 && uF + vF > denHi + errU + errV + errDet))
          )
            continue;
          const sex: number = sy * ez - sz * ey;
          const sey: number = sz * ex - sx * ez;
          const sez: number = sx * ey - sy * ex;
          const permT: number =
            afx * (asy * aez + asz * aey) +
            afy * (asz * aex + asx * aez) +
            afz * (asx * aey + asy * aex);
          const errT: number = 64 * Number.EPSILON * permT + 1e-290;
          const tF: number = signF * (fx * sex + fy * sey + fz * sez);
          if (permT < 1e290 && (tF < -errT || tF > denHi + errT)) continue;
        }

        const grid = finiteBinary64Grid([
          start.x,
          start.y,
          start.z,
          end.x,
          end.y,
          end.z,
          ax,
          ay,
          az,
          bx,
          by,
          bz,
          cx,
          cy,
          cz,
        ]);
        const direction = difference(3, 0);
        const e = difference(9, 6);
        const f = difference(12, 6);
        const s = difference(0, 6);
        const det: bigint = triple(e, direction, f);
        if (!det) {
          if (
            rejectCoplanar &&
            !triple(s, e, f) &&
            crossNonzero(e, f) &&
            overlapsCoplanar(e, f, s, direction)
          )
            return null;
          continue;
        }
        const sign: bigint = det < 0n ? -1n : 1n;
        const den: bigint = sign * det;
        const u: bigint = sign * triple(s, direction, f);
        const v: bigint = sign * triple(e, direction, s);
        const t: bigint = sign * triple(f, s, e);
        if (u < 0n || v < 0n || u + v > den || t < 0n || t > den) continue;
        let x: bigint = den;
        let y: bigint = t;
        while (y) [x, y] = [y, x % y];
        hits.add(`${t / x}/${den / x}`);

        function difference(p: number, q: number): bigint[] {
          return [
            grid[p]! - grid[q]!,
            grid[p + 1]! - grid[q + 1]!,
            grid[p + 2]! - grid[q + 2]!,
          ];
        }
      }
      if (trackBounds) {
        entry.minX = pMinX;
        entry.maxX = pMaxX;
        entry.minY = pMinY;
        entry.maxY = pMaxY;
        entry.minZ = pMinZ;
        entry.maxZ = pMaxZ;
        entry.boundsReady = true;
      }
      count += hits.size;

      function loadVertex(i: number): number {
        const j: number = indices?.[i] ?? i;
        if (!ready[j]) {
          const p: IAutoMovieVector3 = at({
            x: scale.x * positions[3 * j]!,
            y: scale.y * positions[3 * j + 1]!,
            z: scale.z * positions[3 * j + 2]!,
          });
          wx[j] = p.x;
          wy[j] = p.y;
          wz[j] = p.z;
          ready[j] = 1;
        }
        return j;
      }
    }
    return count;
  }

  function triple(a: bigint[], b: bigint[], c: bigint[]): bigint {
    return a[0]! * cross(b, c, 1, 2) +
      a[1]! * cross(b, c, 2, 0) +
      a[2]! * cross(b, c, 0, 1);
  }

  function cross(a: bigint[], b: bigint[], i: number, j: number): bigint {
    return a[i]! * b[j]! - a[j]! * b[i]!;
  }

  function crossNonzero(a: bigint[], b: bigint[]): boolean {
    return !!(cross(a, b, 0, 1) || cross(a, b, 1, 2) || cross(a, b, 2, 0));
  }

  function overlapsCoplanar(
    e: bigint[],
    f: bigint[],
    start: bigint[],
    step: bigint[],
  ): boolean {
    for (let i: number = 0; i < 3; ++i) {
      const j: number = (i + 1) % 3;
      const d: bigint = cross(e, f, i, j);
      if (!d) continue;
      const sign: bigint = d > 0n ? 1n : -1n;
      const u: bigint = sign * cross(start, f, i, j);
      const v: bigint = sign * cross(e, start, i, j);
      const du: bigint = sign * cross(step, f, i, j);
      const dv: bigint = sign * cross(e, step, i, j);
      let low: bigint = 0n;
      let high: bigint = 1n;
      let l: bigint = 1n;
      let h: bigint = 1n;
      for (
        const [a, b] of
        [
          [u, du],
          [v, dv],
          [sign * d - u - v, -du - dv],
        ] as const
      ) {
        if (!b && a < 0n) return false;
        if (b > 0n && -a * l > low * b) [low, l] = [-a, b];
        if (b < 0n && a * h < high * -b) [high, h] = [a, -b];
      }
      return low * h <= high * l;
    }
    return false;
  }
}
