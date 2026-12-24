import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

// Generated indexed surfaces already own their connectivity. A folded or
// collapsed row can leave a zero face even when all vertex normals survive.
export function finishFormMesh(
  mesh: IAutoMovieMesh,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  const p: ArrayLike<number> = mesh.positions;
  const n: ArrayLike<number> = mesh.normals!;
  const uv: ArrayLike<number> = mesh.uvs!;
  const indices: ArrayLike<number> = mesh.indices!;
  for (let i: number = 0; i < p.length; i += 3) {
    const j: number = (i / 3) * 2;
    const magnitude: number = Math.max(
      Math.abs(n[i]!),
      Math.abs(n[i + 1]!),
      Math.abs(n[i + 2]!),
    );
    // Generated positions, texture coordinates or normals can overflow binary64.
    if (magnitude <= 0 || Math.max(magnitude, Math.abs(uv[j]!), Math.abs(uv[j + 1]!),
      Math.abs(p[i]!), Math.abs(p[i + 1]!), Math.abs(p[i + 2]!)) === Infinity)
      return refuseGeometry("mesh", "Generated point, texture coordinates or normal cannot be represented.", {
        path: "$input", value: i / 3,
      });
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const x: number = p[b]! - p[a]!;
    const y: number = p[b + 1]! - p[a + 1]!;
    const z: number = p[b + 2]! - p[a + 2]!;
    const u: number = p[c]! - p[a]!;
    const v: number = p[c + 1]! - p[a + 1]!;
    const w: number = p[c + 2]! - p[a + 2]!;
    const area: number = Math.max(
      Math.abs(y * w - z * v),
      Math.abs(z * u - x * w),
      Math.abs(x * v - y * u),
    );
    // Cross-product face area can overflow binary64 on extreme coordinates.
    if (area <= 0 || area === Infinity)
      return refuseGeometry("mesh", "Generated face has no representable area.", { value: i / 3 });
  }
  return { success: true, value: mesh };
}
