import type {
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IPartDetailCheck } from "./IPartDetailCheck";

/**
 * Compute a cheap, deterministic geometry digest of a compiled model's drawn
 * surfaces without producing any picture.
 *
 * Part and material identifiers (which may carry the registered model id) are
 * excluded so identical geometry drawn under `"low"` and `"high"` yields the
 * exact same digest.
 */
export function partSurfaceDigest(
  model: IAutoMovieModel,
): IPartDetailCheck.ISurfaceDigest {
  let primitiveCount: number = 0;
  let meshCount: number = 0;
  let vertexCount: number = 0;
  let triangleCount: number = 0;

  const materials: Map<string, IAutoMovieMaterial> = new Map(
    model.materials.map((m) => [m.id, m]),
  );

  const partSignatures: string[] = [];
  for (const part of model.parts) {
    const sig: IPartSig = hashPart(part, materials);
    primitiveCount += sig.primitiveCount;
    meshCount += sig.meshCount;
    vertexCount += sig.vertexCount;
    triangleCount += sig.triangleCount;
    partSignatures.push(sig.digest);
  }
  partSignatures.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const state: IHashState = createHash();
  mixInt(state, partSignatures.length);
  for (const sig of partSignatures) mixStr(state, sig);

  return {
    partCount: model.parts.length,
    primitiveCount,
    meshCount,
    vertexCount,
    triangleCount,
    digest: `${model.parts.length}:${primitiveCount}:${meshCount}:${vertexCount}:${triangleCount}:${finishHash(state)}`,
  };
}

interface IPartSig {
  readonly primitiveCount: number;
  readonly meshCount: number;
  readonly vertexCount: number;
  readonly triangleCount: number;
  readonly digest: string;
}

interface IHashState {
  h1: number;
  h2: number;
}

function createHash(): IHashState {
  return { h1: 0x811c9dc5, h2: 0x01000193 };
}

function mixInt(state: IHashState, n: number): void {
  const v: number = n | 0;
  state.h1 = Math.imul(state.h1 ^ v, 0x01000193);
  state.h2 = Math.imul(state.h2 ^ (v + 0x9e3779b9), 0x85ebca6b);
}

function mixNum(state: IHashState, n: number): void {
  mixInt(state, Math.round(n * 1e6));
}

function mixStr(state: IHashState, s: string): void {
  mixInt(state, s.length);
  for (let i: number = 0; i < s.length; i++) mixInt(state, s.charCodeAt(i));
}

function finishHash(state: IHashState): string {
  const u1: string = (state.h1 >>> 0).toString(16).padStart(8, "0");
  const u2: string = (state.h2 >>> 0).toString(16).padStart(8, "0");
  return `${u1}${u2}`;
}

function mixTransform(state: IHashState, t: IAutoMovieTransform | null): void {
  if (t === null) {
    mixInt(state, 0);
    return;
  }
  mixInt(state, 1);
  mixNum(state, t.translation.x);
  mixNum(state, t.translation.y);
  mixNum(state, t.translation.z);
  mixNum(state, t.rotation.x);
  mixNum(state, t.rotation.y);
  mixNum(state, t.rotation.z);
  mixNum(state, t.rotation.w);
  mixNum(state, t.scale.x);
  mixNum(state, t.scale.y);
  mixNum(state, t.scale.z);
}

function mixMaterial(
  state: IHashState,
  material: IAutoMovieMaterial | undefined,
): void {
  if (material === undefined) {
    mixInt(state, 0);
    return;
  }
  mixInt(state, 1);
  const { id: _ignored, name: _ignoredName, ...rest } = material;
  void _ignored;
  void _ignoredName;
  mixStr(state, JSON.stringify(rest));
}

function mixPrimitive(state: IHashState, shape: IAutoMoviePrimitiveShape): void {
  mixStr(state, JSON.stringify(shape));
}

function hashPart(
  part: IAutoMovieModelPart,
  materials: ReadonlyMap<string, IAutoMovieMaterial>,
): IPartSig {
  const state: IHashState = createHash();
  mixTransform(state, part.transform);
  mixMaterial(
    state,
    part.material === null ? undefined : materials.get(part.material),
  );
  const geom = part.geometry;
  mixStr(state, geom.type);

  let primitiveCount: number = 0;
  let meshCount: number = 0;
  let vertexCount: number = 0;
  let triangleCount: number = 0;

  if (geom.type === "primitive") {
    primitiveCount = 1;
    mixPrimitive(state, geom.shape);
  } else if (geom.type === "mesh") {
    meshCount = 1;
    const { positions, indices } = geom.mesh;
    vertexCount = Math.floor(positions.length / 3);
    triangleCount =
      indices !== null
        ? Math.floor(indices.length / 3)
        : Math.floor(vertexCount / 3);
    mixInt(state, vertexCount);
    mixInt(state, triangleCount);
    const step: number = Math.max(1, Math.floor(positions.length / 96));
    for (let i: number = 0; i < positions.length; i += step)
      mixNum(state, positions[i]!);
    if (positions.length > 0) mixNum(state, positions[positions.length - 1]!);
  } else {
    mixStr(state, JSON.stringify(geom));
  }

  return {
    primitiveCount,
    meshCount,
    vertexCount,
    triangleCount,
    digest: `${geom.type}:${vertexCount}:${triangleCount}:${finishHash(state)}`,
  };
}
