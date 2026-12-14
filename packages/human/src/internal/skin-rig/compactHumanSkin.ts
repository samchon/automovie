import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/**
 * Convert a freshly prepared skin's deformable arrays to their compact typed
 * representations and quantize its base attribute arrays in place, once,
 * before the skin leaves preparation.
 *
 * Quantization happens here and only here: positions, normals, uvs, colors
 * and relief weights round to single precision with `Math.fround` while
 * keeping their `number[]` contract; skin weights, bone indices, morph deltas
 * and contact region ids become typed arrays; and the double-precision
 * contact fields and screening radii stay exact. The archive stores every
 * field losslessly in its compact dtype, so a prepared skin and its decoded
 * copy hold identical values bit for bit and a decode never re-quantizes.
 * Weight slots sum to one in double precision before quantization; the
 * worst-case single-precision sum error of about 2.4e-7 stays within
 * admission's 1e-6 tolerance.
 *
 * Decoded skins already carry these representations, so the conversion is
 * idempotent and costs nothing on the load path.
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
  if (mesh.normals !== null) round32(mesh.normals);
  if (mesh.uvs !== null) round32(mesh.uvs);
  if (mesh.colors !== undefined) round32(mesh.colors);
  if (mesh.reliefWeights !== undefined) round32(mesh.reliefWeights);
  const binding: { boneIndices: number[] | Uint16Array; weights: number[] | Float32Array } | null =
    mesh.skin ?? mesh.partSkin ?? null;
  if (binding !== null) {
    binding.boneIndices = u16(binding.boneIndices);
    binding.weights = f32(binding.weights);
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
  if (target.normals !== null) target.normals = f32(target.normals);
  if (target.indices !== undefined && target.indices !== null)
    target.indices = u32(target.indices);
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
