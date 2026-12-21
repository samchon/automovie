import { AutoMovieGeometryMeshTopologyOperations } from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import { PLANE_NORMAL_EPSILON } from "./PLANE_NORMAL_EPSILON";
import { STRIDE } from "./STRIDE";
import { SURFACE_EPSILON } from "./SURFACE_EPSILON";
import { onTriangle } from "./onTriangle";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function createMeshWindingQuery(
  mesh: IAutoMovieMesh,
): (point: readonly number[]) => IAutoMovieMeshWinding {
  const indices: number[] = triangleIndicesOf(mesh, "Mesh winding queries");
  if (indices.length === 0)
    throw new Error("Mesh winding queries need at least one triangle.");

  // Each kept triangle stores its corners, normal and plane slack in one row.
  const p: number[] = mesh.positions;
  const maxEntries: number = (indices.length / 3) * STRIDE;
  const buffer: Float64Array = new Float64Array(maxEntries);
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
    if (Math.hypot(nx, ny, nz) <= PLANE_NORMAL_EPSILON) continue;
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
    buffer[write + 12] = SURFACE_EPSILON * Math.sqrt(nx * nx + ny * ny + nz * nz);
    write += STRIDE;
  }
  const triangles: Float64Array =
    write === maxEntries ? buffer : buffer.slice(0, write);

  return (point: readonly number[]): IAutoMovieMeshWinding => {
    if (point.length !== 3)
      throw new Error("Mesh winding queries require XYZ coordinates.");
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    let surface: boolean = false;
    let angles: number = 0;
    for (let at: number = 0; at < triangles.length; at += STRIDE) {
      const ux: number = triangles[at]! - px;
      const uy: number = triangles[at + 1]! - py;
      const uz: number = triangles[at + 2]! - pz;
      const vx: number = triangles[at + 3]! - px;
      const vy: number = triangles[at + 4]! - py;
      const vz: number = triangles[at + 5]! - pz;
      const wx: number = triangles[at + 6]! - px;
      const wy: number = triangles[at + 7]! - py;
      const wz: number = triangles[at + 8]! - pz;
      if (
        !surface &&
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
          triangles[at + 9]!,
          triangles[at + 10]!,
          triangles[at + 11]!,
          triangles[at + 12]!,
        )
      )
        surface = true;

      // Van Oosterom and Strackee: tan(omega / 2) = [u v w] / (|u||v||w| +
      // (u.v)|w| + (u.w)|v| + (v.w)|u|), with u, v, w the corners seen from
      // the point; atan2 keeps the half-angle's quadrant.
      const lu: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const lv: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      const lw: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
      const triple: number =
        ux * (vy * wz - vz * wy) +
        uy * (vz * wx - vx * wz) +
        uz * (vx * wy - vy * wx);
      const denominator: number =
        lu * lv * lw +
        (ux * vx + uy * vy + uz * vz) * lw +
        (ux * wx + uy * wy + uz * wz) * lv +
        (vx * wx + vy * wy + vz * wz) * lu;
      angles += 2 * Math.atan2(triple, denominator);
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
