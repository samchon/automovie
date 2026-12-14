import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { skinOctahedralNormalDecode } from "./archive/skinOctahedralNormalDecode";
import { skinOctahedralNormalEncode } from "./archive/skinOctahedralNormalEncode";

/**
 * Convert a freshly prepared skin's deformable arrays to their compact typed
 * representations and quantize its attributes once before the skin leaves
 * preparation.
 *
 * Quantization happens here and only here:
 * - positions, uvs and relief weights round to binary32 in place;
 * - unit base normals snap to Cigolle et al. (2014) octahedral `I16` fixed
 *   points (`< 1e-4` rad);
 * - colours in `[0, 1]` snap to normalized `U8` (`Math.fround(q / 255)`);
 * - skin weights quantize per vertex row via largest-remainder `U16`
 *   apportionment (`sum === 65535`) into `Float32Array`, keeping weight sums
 *   within `2.4e-7` of one (`< 1e-6` admission);
 * - morph position deltas become `Float32Array`, morph normal deltas in
 *   `[-2, 2]` snap to `I16` steps (`2 / 32767`) in `Float32Array`, bone
 *   indices become `Uint16Array`, sparse target indices become `Uint32Array`,
 *   and contact region ids become `Int8Array`;
 * - material coordinates, contact HRBF fields and screening radii stay `F64`.
 *
 * The archive stores every field losslessly in its compact dtype, so a
 * prepared skin and its decoded copy hold identical values bit for bit and
 * repeated compaction is idempotent.
 */
export function compactHumanSkin(
  data: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate">,
): void {
  compactMesh(data.bodyMesh);
  for (const eye of data.eyeMeshes) compactMesh(eye.mesh);
  for (const part of data.mouthMeshes) compactMesh(part.mesh);
}

function compactMesh(mesh: IAutoMovieMesh): void {
  round32(mesh.positions);
  if (mesh.normals !== null) compactMeshNormals(mesh.normals);
  if (mesh.uvs !== null) round32(mesh.uvs);
  if (mesh.colors !== undefined) compactColors(mesh.colors);
  if (mesh.reliefWeights !== undefined) round32(mesh.reliefWeights);
  const binding:
    | {
        boneIndices: number[] | Uint16Array;
        weights: number[] | Float32Array;
        influences?: number;
      }
    | null = mesh.skin ?? mesh.partSkin ?? null;
  if (binding !== null) {
    const stride: number = binding.influences ?? 4;
    binding.boneIndices = u16(binding.boneIndices);
    binding.weights = compactWeights(binding.weights, stride);
  }
  if (mesh.skin?.strain !== undefined)
    mesh.skin.strain.radii = f64(mesh.skin.strain.radii);
  if (mesh.targets !== undefined)
    for (const target of mesh.targets) compactTarget(target);
  if (mesh.contact !== undefined) {
    mesh.contact.vertexRegions = i8(mesh.contact.vertexRegions);
    for (const region of mesh.contact.regions) {
      region.centres = f64(region.centres);
      region.alphas = f64(region.alphas);
      region.betas = f64(region.betas);
      region.bounds = f64(region.bounds);
    }
  }
}

function compactTarget(target: IAutoMovieMeshMorphTarget): void {
  target.positions = f32(target.positions);
  if (target.normals !== null) target.normals = compactMorphNormals(target.normals);
  if (target.indices !== undefined && target.indices !== null)
    target.indices = u32(target.indices);
}

/** Snap unit base normals to octahedral `I16` fixed points; fall back to `F32`. */
function compactMeshNormals(normals: number[]): void {
  if (normals.length % 3 !== 0 || !allUnitNormals(normals)) {
    round32(normals);
    return;
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const [qx, qy]: [number, number] = skinOctahedralNormalEncode(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    const [nx, ny, nz]: [number, number, number] = skinOctahedralNormalDecode(
      qx,
      qy,
    );
    normals[i] = nx;
    normals[i + 1] = ny;
    normals[i + 2] = nz;
  }
}

/** Whether every triple in a flat normal buffer has unit length within `1e-4`. */
function allUnitNormals(normals: ArrayLike<number>): boolean {
  for (let i: number = 0; i < normals.length; i += 3) {
    const len: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (Math.abs(len - 1) > 1e-4) return false;
  }
  return true;
}

/** Quantize morph normal deltas in `[-2, 2]` to `I16` steps (`2 / 32767`). */
function compactMorphNormals(
  normals: number[] | Float32Array,
): Float32Array {
  for (let i: number = 0; i < normals.length; ++i)
    if (Math.abs(normals[i]!) > 2) return f32(normals);
  const out: Float32Array = new Float32Array(normals.length);
  for (let i: number = 0; i < normals.length; ++i) {
    const q: number = Math.max(
      -32767,
      Math.min(32767, Math.round(normals[i]! * 16383.5)),
    );
    out[i] = q / 16383.5;
  }
  return out;
}

/** Quantize `[0, 1]` colour channels to normalized `U8` in place. */
function compactColors(colors: number[]): void {
  for (let i: number = 0; i < colors.length; ++i) {
    const v: number = colors[i]!;
    if (v < 0 || v > 1) {
      round32(colors);
      return;
    }
  }
  for (let i: number = 0; i < colors.length; ++i)
    colors[i] = Math.fround(Math.round(colors[i]! * 255) / 255);
}

/** Quantize skin weights to `U16` partition-of-unity fixed points, idempotently. */
function compactWeights(
  weights: number[] | Float32Array,
  stride: number,
): Float32Array {
  if (weights instanceof Float32Array && isQuantizedU16Weights(weights, stride))
    return weights;
  for (let i: number = 0; i < weights.length; ++i) {
    const v: number = weights[i]!;
    if (v < 0 || v > 1) return f32(weights);
  }
  return quantizeSkinWeightsU16(weights, stride);
}

/** Whether a `Float32Array` already holds exact `u16 / 65535` rows summing to `65535`. */
function isQuantizedU16Weights(
  weights: Float32Array,
  stride: number,
): boolean {
  if (weights.length % stride !== 0) return false;
  for (let base: number = 0; base < weights.length; base += stride) {
    let sum: number = 0;
    let nonzero: boolean = false;
    for (let k: number = 0; k < stride; ++k) {
      const value: number = weights[base + k]!;
      if (value < 0 || value > 1) return false;
      const q: number = Math.round(value * 65535);
      if (Math.fround(q / 65535) !== value) return false;
      if (q > 0) nonzero = true;
      sum += q;
    }
    if (nonzero && sum !== 65535) return false;
  }
  return true;
}

/** Round every component to the nearest binary32 value, in place. */
function round32(field: number[]): void {
  for (let i: number = 0; i < field.length; ++i) field[i] = Math.fround(field[i]!);
}

function f32(field: number[] | Float32Array): Float32Array {
  return field instanceof Float32Array ? field : Float32Array.from(field);
}

function f64(field: number[] | Float64Array): Float64Array {
  return field instanceof Float64Array ? field : Float64Array.from(field);
}

function u16(field: number[] | Uint16Array): Uint16Array {
  if (field instanceof Uint16Array) return field;
  const copy: Uint16Array = Uint16Array.from(field);
  for (let i: number = 0; i < copy.length; ++i)
    if (copy[i] !== field[i]!) throw new Error("Skin bone index exceeds the compact range");
  return copy;
}

function u32(field: number[] | Uint32Array): Uint32Array {
  if (field instanceof Uint32Array) return field;
  const copy: Uint32Array = Uint32Array.from(field);
  for (let i: number = 0; i < copy.length; ++i)
    if (copy[i] !== field[i]!) throw new Error("Skin vertex index exceeds the compact range");
  return copy;
}

function i8(field: number[] | Int8Array): Int8Array {
  if (field instanceof Int8Array) return field;
  const copy: Int8Array = Int8Array.from(field);
  for (let i: number = 0; i < copy.length; ++i)
    if (copy[i] !== field[i]!) throw new Error("Skin contact region exceeds the compact range");
  return copy;
}
