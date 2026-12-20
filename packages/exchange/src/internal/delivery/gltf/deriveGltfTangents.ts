import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Emit the frame only where UV derivatives and an orthonormal tangent agree.
 *
 * Invert each UV Jacobian for dP/du and dP/dv. On a conformal chart their
 * normalized columns coincide with the normalized gradients that Three r187
 * uses in its derivative shader. The sign of dot(cross(N,T),B) reconstructs
 * the bitangent under mirroring. A seam needs split vertices if its incident
 * faces disagree. Reject a zero Jacobian or any unproved frame.
 */
export function deriveGltfTangents(
  mesh: IAutoMovieMesh,
  positions: Float32Array,
  normals: Float32Array,
): Float32Array | null {
  if (mesh.uvs === null) return null;
  const { subtract, scale, dot, cross } = AutoMovieGeometryVector3;
  const uv: Float32Array = new Float32Array(mesh.uvs);
  const tangents: Float32Array = new Float32Array(4 * (positions.length / 3));
  const elements: number = mesh.indices?.length ?? positions.length / 3;
  for (let i: number = 0; i < elements; i += 3) {
    const a: number = mesh.indices?.[i] ?? i;
    const b: number = mesh.indices?.[i + 1] ?? i + 1;
    const c: number = mesh.indices?.[i + 2] ?? i + 2;
    const origin: IAutoMovieVector3 = read(positions, a);
    const ab: IAutoMovieVector3 = subtract(read(positions, b), origin);
    const ac: IAutoMovieVector3 = subtract(read(positions, c), origin);
    const u: number = uv[2 * b]! - uv[2 * a]!;
    const v: number = uv[2 * b + 1]! - uv[2 * a + 1]!;
    const s: number = uv[2 * c]! - uv[2 * a]!;
    const t: number = uv[2 * c + 1]! - uv[2 * a + 1]!;
    const det: number = u * t - v * s;
    if (det === 0) return null;
    const tangent: IAutoMovieVector3 = subtract(scale(ab, t), scale(ac, v));
    const bitangent: IAutoMovieVector3 = subtract(scale(ac, u), scale(ab, s));
    const length: number = Math.sqrt(dot(tangent, tangent));
    const opposite: number = Math.sqrt(dot(bitangent, bitangent));
    // Compare the encoded chart scales. A 30-degree rotation has columns
    // (sqrt(3)/2, 0, 1/2) and (0, 1, 0) with unequal binary64 squared
    // lengths after packing positions, yet identical binary32 lengths.
    if (!(Math.fround(length) > 0 && Number.isFinite(Math.fround(length))
      && Math.fround(length) === Math.fround(opposite)))
      return null;
    const unit: IAutoMovieVector3 = scale(tangent, Math.sign(det) / length);
    const x: number = Math.fround(unit.x);
    const y: number = Math.fround(unit.y);
    const z: number = Math.fround(unit.z);
    const w: number = Math.sign(det);
    const face: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      cross(ab, ac),
    );
    const bx: number = Math.fround(bitangent.x / opposite);
    const by: number = Math.fround(bitangent.y / opposite);
    const bz: number = Math.fround(bitangent.z / opposite);
    // Compare the actual signed bitangent reconstructed by the recipient
    // with dP/dv. The determinant signs cancel on both sides.
    for (let j: number = i; j < i + 3; ++j) {
      const vertex: number = mesh.indices?.[j] ?? j;
      const nx: number = normals[3 * vertex]!;
      const ny: number = normals[3 * vertex + 1]!;
      const nz: number = normals[3 * vertex + 2]!;
      if (nx !== Math.fround(face.x) || ny !== Math.fround(face.y) || nz !== Math.fround(face.z)
        || Math.fround(ny * z - nz * y) !== bx || Math.fround(nz * x - nx * z) !== by
        || Math.fround(nx * y - ny * x) !== bz)
        return null;
      const k: number = 4 * vertex;
      if (tangents[k + 3] !== 0 && (tangents[k] !== x || tangents[k + 1] !== y
        || tangents[k + 2] !== z || tangents[k + 3] !== w)) return null;
      tangents[k] = x;
      tangents[k + 1] = y;
      tangents[k + 2] = z;
      tangents[k + 3] = w;
    }
  }
  for (let i: number = 0; i < tangents.length; i += 4)
    if (tangents[i + 3] === 0) {
      const normal: IAutoMovieVector3 = read(normals, i / 4);
      const axis: IAutoMovieVector3 = Math.abs(normal.x) < Math.abs(normal.y)
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 };
      const unit: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        cross(normal, axis),
      );
      tangents[i] = unit.x;
      tangents[i + 1] = unit.y;
      tangents[i + 2] = unit.z;
      tangents[i + 3] = 1;
    }
  return tangents;

  function read(values: Float32Array, vertex: number): IAutoMovieVector3 {
    const i: number = 3 * vertex;
    return { x: values[i]!, y: values[i + 1]!, z: values[i + 2]! };
  }
}
