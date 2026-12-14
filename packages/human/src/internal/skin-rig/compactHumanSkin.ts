import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "./archive/attachPreparedMeshBuffers";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { skinOctahedralNormalDecode } from "./archive/skinOctahedralNormalDecode";
import { skinOctahedralNormalEncode } from "./archive/skinOctahedralNormalEncode";

/**
 * Convert a freshly prepared skin's deformable arrays to their compact typed
 * representations and quantize its attributes once before the skin leaves
 * preparation.
 *
 * Quantization happens here (with skin weights pre-quantized to the same
 * `U16` fixed points before target baking in `prepareHumanSkin` and verified
 * idempotently here):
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
  const existing: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(mesh);
  const buffers: IPreparedMeshBuffers = {};
  const rawPositions: ArrayLike<number> = existing?.positions ?? mesh.positions;
  buffers.positions = f32(rawPositions);
  const rawNormals: ArrayLike<number> | null =
    existing?.normals !== undefined ? existing.normals : mesh.normals;
  if (rawNormals !== null) buffers.normals = compactMeshNormals(rawNormals);
  const rawUvs: ArrayLike<number> | null =
    existing?.uvs !== undefined ? existing.uvs : mesh.uvs;
  if (rawUvs !== null) buffers.uvs = f32(rawUvs);
  const rawColors: ArrayLike<number> | undefined =
    existing?.colors !== undefined ? existing.colors : mesh.colors;
  if (rawColors !== undefined) buffers.colors = compactColors(rawColors);
  const rawReliefWeights: ArrayLike<number> | undefined =
    existing?.reliefWeights !== undefined
      ? existing.reliefWeights
      : mesh.reliefWeights;
  if (rawReliefWeights !== undefined)
    buffers.reliefWeights = f32(rawReliefWeights);
  const rawIndices: ArrayLike<number> | null | undefined =
    existing?.indices !== undefined ? existing.indices : mesh.indices;
  if (rawIndices !== null && rawIndices !== undefined)
    buffers.indices = compactIndices(rawIndices);
  attachPreparedMeshBuffers(mesh, buffers);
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

/** Snap unit base normals to octahedral `I16` fixed points into `Float32Array`; fall back to `F32`. */
function compactMeshNormals(normals: ArrayLike<number>): Float32Array {
  if (normals.length % 3 !== 0 || !allUnitNormals(normals))
    return f32(normals);
  const out: Float32Array =
    normals instanceof Float32Array ? normals : new Float32Array(normals.length);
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
    out[i] = nx;
    out[i + 1] = ny;
    out[i + 2] = nz;
  }
  return out;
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
    // Math.round can return -0, which has no distinct I16 representation.
    out[i] = q === 0 ? 0 : q / 16383.5;
  }
  return out;
}

/** Quantize `[0, 1]` colour channels to normalized `U8` in `Float32Array`. */
function compactColors(colors: ArrayLike<number>): Float32Array {
  for (let i: number = 0; i < colors.length; ++i) {
    const v: number = colors[i]!;
    if (v < 0 || v > 1) return f32(colors);
  }
  const out: Float32Array =
    colors instanceof Float32Array ? colors : new Float32Array(colors.length);
  for (let i: number = 0; i < colors.length; ++i)
    out[i] = Math.round(colors[i]! * 255) / 255;
  return out;
}

/** Pack triangle indices as `Uint16Array` when all entries fit `<= 65535`, else `Uint32Array`. */
function compactIndices(
  indices: ArrayLike<number>,
): Uint16Array | Uint32Array {
  if (indices instanceof Uint16Array || indices instanceof Uint32Array)
    return indices;
  let fitsU16: boolean = true;
  for (let i: number = 0; i < indices.length; ++i) {
    const value: number = indices[i]!;
    if (!Number.isInteger(value) || value < 0 || value > 65535) {
      fitsU16 = false;
      break;
    }
  }
  if (fitsU16) return Uint16Array.from(indices);
  return u32(indices);
}

/** Quantize skin weights to `U16` partition-of-unity fixed points, idempotently. */
function compactWeights(
  weights: number[] | Float32Array,
  stride: number,
): Float32Array {
  if (isQuantizedU16Weights(weights, stride)) return f32(weights);
  for (let i: number = 0; i < weights.length; ++i) {
    const v: number = weights[i]!;
    if (v < 0 || v > 1) return f32(weights);
  }
  return quantizeSkinWeightsU16(weights, stride);
}

/** Whether a weight buffer already holds exact `u16 / 65535` rows summing to `65535`. */
function isQuantizedU16Weights(
  weights: ArrayLike<number>,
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

function f32(field: ArrayLike<number>): Float32Array {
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

function u32(field: ArrayLike<number>): Uint32Array {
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
