import type { IAutoMovieCompilerModel, IAutoMovieCompilerRegistry, IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { cross, dot, normalize, scale, subtract } from "../vectors/vector3";

// Three r187 7e89746a687b src/core/BufferGeometry.js:837-984,
// src/renderers/shaders/ShaderChunk/normalmap_pars_fragment.glsl.js:20-40.
// Preserve the packed derivative test before any averaging of tangent rows.
export function modelTangents(
  { positions, normals, uvs: uv, indices }: IAutoMovieCompilerModel.ITangents,
): IAutoMovieResult<Float32Array, IAutoMovieCompilerRegistry.IRelative<"range">, null> {
  const count: number = positions.length / 3;
  if (!Number.isInteger(count) || count < 3 || normals.length !== positions.length || uv.length !== count * 2)
    return refuse("positions", 0, "The position, normal and texture rows do not describe the same triangle mesh.");
  if (!(indices?.length ?? count) || (indices?.length ?? count) % 3)
    return refuse("indices", 0, "Specify complete triangles.");
  for (let v: number = 0; v < count; ++v) {
    const len: number = Math.hypot(normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!);
    // Each rounded normal component has relative error at most 2^-24.
    if (!(Math.abs(len - 1) <= 1 / 0x100_0000))
      return refuse("normals", v * 3, "Supply a binary32 unit normal.");
    if (!Number.isFinite(uv[v * 2]) || !Number.isFinite(uv[v * 2 + 1]))
      return refuse("uvs", v * 2, "Supply finite texture coordinates.");
    for (let k: number = 3 * v; k < 3 * v + 3; ++k)
      if (!Number.isFinite(positions[k])) return refuse("positions", k, "Supply finite positions.");
  }
  for (const [i, index] of (indices ?? []).entries())
    if (!(Number.isInteger(index) && index >= 0 && index < count))
      return refuse("indices", i, "A triangle references a missing vertex.");
  const tangents: Float32Array = new Float32Array(4 * (positions.length / 3));
  const elements: number = indices?.length ?? positions.length / 3;
  for (let i: number = 0; i < elements; i += 3) {
    const a: number = indices?.[i] ?? i;
    const b: number = indices?.[i + 1] ?? i + 1;
    const c: number = indices?.[i + 2] ?? i + 2;
    const origin: IAutoMovieVector3 = read(positions, a);
    const ab: IAutoMovieVector3 = subtract(read(positions, b), origin);
    const ac: IAutoMovieVector3 = subtract(read(positions, c), origin);
    const u: number = uv[2 * b]! - uv[2 * a]!;
    const v: number = uv[2 * b + 1]! - uv[2 * a + 1]!;
    const s: number = uv[2 * c]! - uv[2 * a]!;
    const t: number = uv[2 * c + 1]! - uv[2 * a + 1]!;
    const det: number = u * t - v * s;
    if (det === 0) return refuse("uvs", a * 2, "The UV Jacobian is singular.");
    const tangent: IAutoMovieVector3 = subtract(scale(ab, t), scale(ac, v));
    const bitangent: IAutoMovieVector3 = subtract(scale(ac, u), scale(ab, s));
    const length: number = Math.sqrt(dot(tangent, tangent));
    const opposite: number = Math.sqrt(dot(bitangent, bitangent));
    // Compare the encoded chart scales. A 30-degree rotation has columns
    // (sqrt(3)/2, 0, 1/2) and (0, 1, 0) with unequal binary64 squared
    // lengths after packing positions, yet identical binary32 lengths.
    if (!(Math.fround(length) > 0 && Number.isFinite(Math.fround(length))
      && Math.fround(length) === Math.fround(opposite)))
      return refuse("uvs", a * 2, "The chart scales disagree at binary32 precision.");
    const unit: IAutoMovieVector3 = scale(tangent, Math.sign(det) / length);
    const x: number = Math.fround(unit.x);
    const y: number = Math.fround(unit.y);
    const z: number = Math.fround(unit.z);
    const w: number = Math.sign(det);
    const face: IAutoMovieVector3 = normalize(
      cross(ab, ac),
    );
    const bx: number = Math.fround(bitangent.x / opposite);
    const by: number = Math.fround(bitangent.y / opposite);
    const bz: number = Math.fround(bitangent.z / opposite);
    // Compare the actual signed bitangent reconstructed by the recipient
    // with dP/dv. The determinant signs cancel on both sides.
    for (let j: number = i; j < i + 3; ++j) {
      const vertex: number = indices?.[j] ?? j;
      const nx: number = normals[3 * vertex]!;
      const ny: number = normals[3 * vertex + 1]!;
      const nz: number = normals[3 * vertex + 2]!;
      if (nx !== Math.fround(face.x) || ny !== Math.fround(face.y) || nz !== Math.fround(face.z)
        || Math.fround(ny * z - nz * y) !== bx || Math.fround(nz * x - nx * z) !== by
        || Math.fround(nx * y - ny * x) !== bz)
        return refuse("normals", vertex * 3, "The signed bitangent disagrees with the UV derivative.");
      const k: number = 4 * vertex;
      if (tangents[k + 3] !== 0 && (tangents[k] !== x || tangents[k + 1] !== y
        || tangents[k + 2] !== z || tangents[k + 3] !== w)) return refuse("uvs", vertex * 2, "Shared frames disagree. Split the vertex at this seam.");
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
      const unit: IAutoMovieVector3 = normalize(
        cross(normal, axis),
      );
      tangents[i] = unit.x;
      tangents[i + 1] = unit.y;
      tangents[i + 2] = unit.z;
      tangents[i + 3] = 1;
    }
  return { success: true, value: tangents };

  function refuse(field: string, i: number, reason: string): IAutoMovieResult.IFailure<
    null, IAutoMovieCompilerRegistry.IRelative<"range">
  > {
    return { success: false, value: null, errors: [
      familyFinding("model.tangents", "range", [field, i], null, reason,
        "Supply aligned, nondegenerate triangles with conformal UV coordinates and separate rows at seams."),
    ] };
  }

  function read(values: Float32Array, vertex: number): IAutoMovieVector3 {
    const i: number = 3 * vertex;
    return { x: values[i]!, y: values[i + 1]!, z: values[i + 2]! };
  }
}
