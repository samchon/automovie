import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "./archive/attachPreparedMeshBuffers";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { compactHumanSkinTargets } from "./compactHumanSkinTargets";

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
 * - morph position deltas snap to steps of `2^-20` m, morph normal deltas in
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
  compactHumanSkinTargets(mesh.targets);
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

/** Snap unit base normals to octahedral `I16` fixed points into `Float32Array`; fall back to `F32`. */
function compactMeshNormals(normals: ArrayLike<number>): Float32Array {
  if (normals.length % 3 !== 0 || !allUnitNormals(normals)) return f32(normals);
  const out: Float32Array =
    normals instanceof Float32Array
      ? normals
      : new Float32Array(normals.length);
  for (let i: number = 0; i < normals.length; i += 3) {
    const x: number = normals[i]!;
    const y: number = normals[i + 1]!;
    const z: number = normals[i + 2]!;
    const sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
    let qx: number = 0;
    let qy: number = 0;
    if (sum !== 0) {
      let ox: number = x / sum;
      let oy: number = y / sum;
      if (z < 0) {
        const foldedX: number = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
        const foldedY: number = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
        ox = foldedX;
        oy = foldedY;
      }
      qx = Math.max(-32767, Math.min(32767, Math.round(ox * 32767)));
      qy = Math.max(-32767, Math.min(32767, Math.round(oy * 32767)));
      if (Math.abs(qx) === 32767 && qy < 0) qy = -qy;
      if (Math.abs(qy) === 32767 && qx < 0) qx = -qx;
      if (qx === 0) qx = 0;
      if (qy === 0) qy = 0;
    }
    // Exact integer-unit inverse octahedral map matching decodeOctahedralNormals.
    const iz: number = 32767 - Math.abs(qx) - Math.abs(qy);
    const t: number = iz < 0 ? -iz : 0;
    const rx: number = qx + (qx >= 0 ? -t : t);
    const ry: number = qy + (qy >= 0 ? -t : t);
    const dx: number = rx === 0 ? 0 : rx;
    const dy: number = ry === 0 ? 0 : ry;
    const dz: number = iz === 0 ? 0 : iz;
    const length: number = Math.hypot(dx, dy, dz) || 1;
    out[i] = dx / length;
    out[i + 1] = dy / length;
    out[i + 2] = dz / length;
  }
  return out;
}

/** Whether every triple in a flat normal buffer has unit length within `1e-4`. */
function allUnitNormals(normals: ArrayLike<number>): boolean {
  for (let i: number = 0; i < normals.length; i += 3) {
    const x: number = normals[i]!;
    const y: number = normals[i + 1]!;
    const z: number = normals[i + 2]!;
    const len2: number = x * x + y * y + z * z;
    if (len2 >= 0.99980002 && len2 <= 1.00019998) continue;
    if (Math.abs(Math.hypot(x, y, z) - 1) > 1e-4) return false;
  }
  return true;
}

/** Quantize `[0, 1]` colour channels to normalized `U8` in `Float32Array`. */
function compactColors(colors: ArrayLike<number>): Float32Array {
  const len: number = colors.length;
  const out: Float32Array = new Float32Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = colors[i]!;
    if (v === 1) {
      out[i] = 1;
      continue;
    }
    if (v === 0) continue;
    if (v < 0 || v > 1) return f32(colors);
    out[i] = Math.round(v * 255) / 255;
  }
  if (colors instanceof Float32Array) {
    colors.set(out);
    return colors;
  }
  return out;
}

/** Pack triangle indices as `Uint16Array` when all entries fit `<= 65535`, else `Uint32Array`. */
function compactIndices(
  indices: ArrayLike<number>,
): Uint16Array | Uint32Array {
  if (indices instanceof Uint16Array) return indices;
  let fitsU16: boolean = true;
  for (let i: number = 0; i < indices.length; ++i) {
    const value: number = indices[i]!;
    if ((value | 0) !== value || value < 0 || value > 65535) {
      fitsU16 = false;
      break;
    }
  }
  if (fitsU16) return new Uint16Array(indices);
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
      if (value === 0) continue;
      if (value === 1) {
        nonzero = true;
        sum += 65535;
        continue;
      }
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
  return field instanceof Float32Array ? field : new Float32Array(field);
}

function f64(field: number[] | Float64Array): Float64Array {
  return field instanceof Float64Array ? field : new Float64Array(field);
}

function u16(field: number[] | Uint16Array): Uint16Array {
  if (field instanceof Uint16Array) return field;
  const len: number = field.length;
  const copy: Uint16Array = new Uint16Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = field[i]!;
    if ((v & 0xffff) !== v)
      throw new Error("Skin bone index exceeds the compact range");
    copy[i] = v;
  }
  return copy;
}

function u32(field: ArrayLike<number>): Uint32Array {
  if (field instanceof Uint32Array) return field;
  const len: number = field.length;
  const copy: Uint32Array = new Uint32Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = field[i]!;
    if ((v >>> 0) !== v)
      throw new Error("Skin vertex index exceeds the compact range");
    copy[i] = v;
  }
  return copy;
}

function i8(field: number[] | Int8Array): Int8Array {
  if (field instanceof Int8Array) return field;
  const len: number = field.length;
  const copy: Int8Array = new Int8Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = field[i]!;
    if (((v << 24) >> 24) !== v)
      throw new Error("Skin contact region exceeds the compact range");
    copy[i] = v;
  }
  return copy;
}
