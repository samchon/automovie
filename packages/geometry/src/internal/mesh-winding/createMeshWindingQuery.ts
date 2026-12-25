import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { STRIDE } from "./STRIDE";
import { meshSurfaceRounding } from "./meshSurfaceRounding";
import { onTriangle } from "./onTriangle";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function createMeshWindingQuery(
  mesh: IAutoMovieMesh,
): (point: readonly number[]) => IAutoMovieMeshWinding {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Mesh winding queries",
  );
  if (indices.length === 0)
    throw new Error("Mesh winding queries need at least one triangle.");

  // Each kept triangle stores its corners, normal and plane slack in one row.
  const p: ArrayLike<number> = mesh.positions;
  const rounding: number = meshSurfaceRounding(p);
  const maxEntries: number = (indices.length / 3) * STRIDE;
  const buffer: Float64Array = new Float64Array(maxEntries);
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  let write: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = indices[at]! * 3;
    const b: number = indices[at + 1]! * 3;
    const c: number = indices[at + 2]! * 3;
    const ax: number = p[a]!;
    const ay: number = p[a + 1]!;
    const az: number = p[a + 2]!;
    const bx: number = p[b]!;
    const by: number = p[b + 1]!;
    const bz: number = p[b + 2]!;
    const cx: number = p[c]!;
    const cy: number = p[c + 1]!;
    const cz: number = p[c + 2]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    const anx: number = nx < 0 ? -nx : nx;
    const any: number = ny < 0 ? -ny : ny;
    const anz: number = nz < 0 ? -nz : nz;
    const maxN: number =
      anx > any ? (anx > anz ? anx : anz) : any > anz ? any : anz;
    const nLen: number =
      maxN === 0
        ? 0
        : maxN > 1e-150 && maxN < 1e150
          ? Math.sqrt(nx * nx + ny * ny + nz * nz)
          : hypotBinary64(nx, ny, nz);
    // A triangle without area covers no solid angle from anywhere.
    if (nLen === 0) continue;
    if (ax < minX) minX = ax;
    if (bx < minX) minX = bx;
    if (cx < minX) minX = cx;
    if (ax > maxX) maxX = ax;
    if (bx > maxX) maxX = bx;
    if (cx > maxX) maxX = cx;
    if (ay < minY) minY = ay;
    if (by < minY) minY = by;
    if (cy < minY) minY = cy;
    if (ay > maxY) maxY = ay;
    if (by > maxY) maxY = by;
    if (cy > maxY) maxY = cy;
    if (az < minZ) minZ = az;
    if (bz < minZ) minZ = bz;
    if (cz < minZ) minZ = cz;
    if (az > maxZ) maxZ = az;
    if (bz > maxZ) maxZ = bz;
    if (cz > maxZ) maxZ = cz;
    buffer[write] = ax;
    buffer[write + 1] = ay;
    buffer[write + 2] = az;
    buffer[write + 3] = bx;
    buffer[write + 4] = by;
    buffer[write + 5] = bz;
    buffer[write + 6] = cx;
    buffer[write + 7] = cy;
    buffer[write + 8] = cz;
    buffer[write + 9] = nx;
    buffer[write + 10] = ny;
    buffer[write + 11] = nz;
    buffer[write + 12] = rounding * nLen;
    write += STRIDE;
  }
  const triangles: Float64Array =
    write === maxEntries ? buffer : buffer.slice(0, write);
  const boxMinX: number = minX - rounding;
  const boxMinY: number = minY - rounding;
  const boxMinZ: number = minZ - rounding;
  const boxMaxX: number = maxX + rounding;
  const boxMaxY: number = maxY + rounding;
  const boxMaxZ: number = maxZ + rounding;

  return (point: readonly number[]): IAutoMovieMeshWinding => {
    if (point.length !== 3)
      throw new Error("Mesh winding queries require XYZ coordinates.");
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    let surface: boolean = false;
    const mayTouch: boolean =
      px >= boxMinX &&
      px <= boxMaxX &&
      py >= boxMinY &&
      py <= boxMaxY &&
      pz >= boxMinZ &&
      pz <= boxMaxZ;
    let angles: number = 0;
    const len: number = triangles.length;
    for (let at: number = 0; at < len; at += STRIDE) {
      const ux: number = triangles[at]! - px;
      const uy: number = triangles[at + 1]! - py;
      const uz: number = triangles[at + 2]! - pz;
      const vx: number = triangles[at + 3]! - px;
      const vy: number = triangles[at + 4]! - py;
      const vz: number = triangles[at + 5]! - pz;
      const wx: number = triangles[at + 6]! - px;
      const wy: number = triangles[at + 7]! - py;
      const wz: number = triangles[at + 8]! - pz;
      if (mayTouch && !surface) {
        const nx: number = triangles[at + 9]!;
        const ny: number = triangles[at + 10]!;
        const nz: number = triangles[at + 11]!;
        const slack: number = triangles[at + 12]!;
        const planeDot: number = ux * nx + uy * ny + uz * nz;
        if (
          (planeDot < 0 ? -planeDot : planeDot) <= slack &&
          onTriangle(
            ux,
            uy,
            uz,
            vx,
            vy,
            vz,
            wx,
            wy,
            wz,
            nx,
            ny,
            nz,
            rounding,
          )
        )
          surface = true;
      }

      // Van Oosterom and Strackee: tan(omega / 2) = [u v w] / (|u||v||w| +
      // (u.v)|w| + (u.w)|v| + (v.w)|u|), with u, v, w the corners seen from
      // the point; atan2 keeps the half-angle's quadrant.
      const triple: number =
        ux * (vy * wz - vz * wy) +
        uy * (vz * wx - vx * wz) +
        uz * (vx * wy - vy * wx);
      const lu: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const lv: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      const lw: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
      const denominator: number =
        lu * lv * lw +
        (ux * vx + uy * vy + uz * vz) * lw +
        (ux * wx + uy * wy + uz * wz) * lv +
        (vx * wx + vy * wy + vz * wz) * lu;
      if (triple !== 0 || denominator <= 0)
        angles += 2 * atan2Binary64(triple, denominator);
    }
    // Each half-angle lies in [-pi, pi], so the sum itself cannot overflow.
    const winding: number = angles / (4 * Math.PI);
    return {
      winding,
      surface,
      inside: !surface && Math.abs(winding) >= 0.5,
    };
  };
}
