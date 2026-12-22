import {
  AutoMovieGeometryDisjointSetOperations,
  AutoMovieGeometryText,
  AutoMovieGeometryRenderInventoryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
} from "@automovie/interface";

import type { IMeasureRenderMorphsProps } from "./IMeasureRenderMorphsProps";
import type { IMeasureRenderMorphsResult } from "./IMeasureRenderMorphsResult";


/**
 * Measure the runtime GPU texture count and uncompressed resident bytes of
 * every drawn model's CSR sparse morph layouts in pure arithmetic (#5149).
 *
 * Matches `@automovie/render`'s `splitMeshMorphRegions` partitioning and
 * `buildSparseMorphLayout` packing (`R32UI` offsets + `RGBA32F` nonzero
 * position entries + optional `R32UI`/`RGBA16F` nonzero normal entries with
 * `ceil(sqrt(N))`-class 2D dimensions) without importing `three`. Models
 * without morph targets emit no rows and add zero bytes.
 */
export function measureRenderMorphs(
  props: IMeasureRenderMorphsProps,
): IMeasureRenderMorphsResult {
  const { byId, drawnModels, add }: IMeasureRenderMorphsProps = props;
  const MAX_MORPH_TEXTURE_WIDTH: number = 16384;
  const MAX_SPARSE_MORPH_TARGETS: number = 256;
  let totalTextures: number = 0;
  let totalBytes: number = 0;

  for (const id of [...drawnModels].sort(AutoMovieGeometryText.compareCodeUnits)) {
    const model: IAutoMovieModel = byId.get(id)!;
    const materials: Map<string, IAutoMovieMaterial> = new Map(
      model.materials.map(
        (m: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [m.id, m],
      ),
    );
    let modelTextures: number = 0;
    let modelBytes: number = 0;

    for (const part of model.parts) {
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
      if (targets.length === 0) continue;
      const material: IAutoMovieMaterial | undefined =
        part.material === null ? undefined : materials.get(part.material);
      const buffers: AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers | undefined =
        AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(mesh);
      const rawPositions: Float32Array | readonly number[] =
        buffers?.positions ?? mesh.positions;
      const rawIndices: Uint16Array | Uint32Array | readonly number[] | null =
        buffers?.indices !== undefined ? buffers.indices : mesh.indices;
      const vertexCount: number = rawPositions.length / 3;
      const worn: boolean = material?.wear !== undefined;
      const split: boolean =
        part.attachedBone === null &&
        mesh.skin !== null &&
        rawIndices !== null &&
        !worn;
      const measured: IMeasureRenderMorphsResult = split
        ? measureSplitMesh(mesh, vertexCount, rawIndices!, targets)
        : worn && rawIndices !== null
          ? measureExpandedMesh(vertexCount, rawIndices, targets)
          : measureWholeMesh(vertexCount, targets);
      modelTextures += measured.textures;
      modelBytes += measured.bytes;
    }

    if (modelBytes > 0) {
      add(
        `model:${id}`,
        `models["${id}"].morphs`,
        "textures",
        modelTextures,
        "runtime",
      );
      add(
        `model:${id}`,
        `models["${id}"].morphs`,
        "textureBytes",
        modelBytes,
        "runtime",
      );
      totalTextures += modelTextures;
      totalBytes += modelBytes;
    }
  }

  return { textures: totalTextures, bytes: totalBytes };

  function measureWholeMesh(
    vertexCount: number,
    targets: readonly IAutoMovieMeshMorphTarget[],
  ): IMeasureRenderMorphsResult {
    if (targets.length > MAX_SPARSE_MORPH_TARGETS)
      throw new RangeError(
        `Sparse morph layout supports at most ${MAX_SPARSE_MORPH_TARGETS} targets per region, received ${targets.length}.`,
      );
    let posEntries: number = 0;
    let normEntries: number = 0;
    for (let t: number = 0; t < targets.length; ++t) {
      const target: IAutoMovieMeshMorphTarget = targets[t]!;
      const indices: ArrayLike<number> | null = target.indices ?? null;
      const positions: ArrayLike<number> = target.positions;
      const normals: ArrayLike<number> | null = target.normals;
      const count: number = indices === null ? vertexCount : indices.length;
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        if (hasNonzeroTriple(positions, o)) ++posEntries;
        if (normals !== null && hasNonzeroTriple(normals, o)) ++normEntries;
      }
    }
    return layoutCost(vertexCount, posEntries, normEntries);
  }

  function measureExpandedMesh(
    vertexCount: number,
    meshIndices: ArrayLike<number>,
    targets: readonly IAutoMovieMeshMorphTarget[],
  ): IMeasureRenderMorphsResult {
    if (targets.length > MAX_SPARSE_MORPH_TARGETS)
      throw new RangeError(
        `Sparse morph layout supports at most ${MAX_SPARSE_MORPH_TARGETS} targets per region, received ${targets.length}.`,
      );
    const useCount: Uint32Array = new Uint32Array(vertexCount);
    for (let c: number = 0; c < meshIndices.length; ++c) {
      const v: number = meshIndices[c]!;
      useCount[v] = useCount[v]! + 1;
    }
    let posEntries: number = 0;
    let normEntries: number = 0;
    for (let t: number = 0; t < targets.length; ++t) {
      const target: IAutoMovieMeshMorphTarget = targets[t]!;
      const indices: ArrayLike<number> | null = target.indices ?? null;
      const positions: ArrayLike<number> = target.positions;
      const normals: ArrayLike<number> | null = target.normals;
      const count: number = indices === null ? vertexCount : indices.length;
      for (let k: number = 0; k < count; ++k) {
        const v: number = indices === null ? k : indices[k]!;
        const copies: number = useCount[v]!;
        if (copies === 0) continue;
        const o: number = 3 * k;
        if (hasNonzeroTriple(positions, o)) posEntries += copies;
        if (normals !== null && hasNonzeroTriple(normals, o))
          normEntries += copies;
      }
    }
    return layoutCost(meshIndices.length, posEntries, normEntries);
  }

  function measureSplitMesh(
    mesh: IAutoMovieMesh,
    vertexCount: number,
    indices: ArrayLike<number>,
    targets: readonly IAutoMovieMeshMorphTarget[],
  ): IMeasureRenderMorphsResult {
    const triangleCount: number = indices.length / 3;

    const parent: number[] = AutoMovieGeometryDisjointSetOperations.createDisjointSet(targets.length);

    const owner: Int32Array = new Int32Array(vertexCount).fill(-1);
    for (let t: number = 0; t < targets.length; ++t) {
      const target: IAutoMovieMeshMorphTarget = targets[t]!;
      const verts: ArrayLike<number> | null = target.indices ?? null;
      const count: number = verts === null ? vertexCount : verts.length;
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        const moved: boolean =
          hasNonzeroTriple(target.positions, o) ||
          (target.normals !== null && hasNonzeroTriple(target.normals, o));
        if (!moved) continue;
        const v: number = verts === null ? k : verts[k]!;
        if (owner[v] === -1) owner[v] = t;
        else AutoMovieGeometryDisjointSetOperations.joinDisjointSet(parent, owner[v]!, t);
      }
    }
    for (let f: number = 0; f < triangleCount; ++f) {
      let first: number = -1;
      for (let k: number = 0; k < 3; ++k) {
        const t: number = owner[indices[3 * f + k]!]!;
        if (t === -1) continue;
        if (first === -1) first = t;
        else AutoMovieGeometryDisjointSetOperations.joinDisjointSet(parent, first, t);
      }
    }

    const regionOfRoot: Int32Array = new Int32Array(targets.length).fill(-1);
    const regions: number[][] = [];
    for (let t: number = 0; t < targets.length; ++t) {
      const root: number = AutoMovieGeometryDisjointSetOperations.findDisjointSet(parent, t);
      if (regionOfRoot[root] === -1) {
        regionOfRoot[root] = regions.length;
        regions.push([]);
      }
      regions[regionOfRoot[root]!]!.push(t);
    }

    const active: Set<number> = new Set();
    if (mesh.contact !== undefined) {
      const pairs: readonly (readonly [number, number])[] = mesh.contact.pairs;
      for (let i: number = 0; i < pairs.length; ++i) {
        const pair: readonly [number, number] = pairs[i]!;
        active.add(pair[0]);
        active.add(pair[1]);
      }
    }
    const offset: number = regions.length + 1;
    const pieceCount: number = active.size === 0 ? offset : 2 * offset;
    const pieceOfTriangle: Int32Array = new Int32Array(triangleCount);
    const start: Int32Array = new Int32Array(pieceCount + 1);
    for (let f: number = 0; f < triangleCount; ++f) {
      let piece: number = 0;
      for (let k: number = 0; k < 3 && piece === 0; ++k) {
        const t: number = owner[indices[3 * f + k]!]!;
        if (t !== -1) piece = 1 + regionOfRoot[AutoMovieGeometryDisjointSetOperations.findDisjointSet(parent, t)]!;
      }
      if (mesh.contact !== undefined)
        for (let k: number = 0; k < 3; ++k) {
          if (!active.has(mesh.contact.vertexRegions[indices[3 * f + k]!]!))
            continue;
          piece += offset;
          break;
        }
      pieceOfTriangle[f] = piece;
      start[piece + 1] = start[piece + 1]! + 1;
    }

    let occupied: number = 0;
    for (let p: number = 0; p < pieceCount; ++p) {
      const nextCount: number = start[p + 1]!;
      if (nextCount !== 0) ++occupied;
      start[p + 1] = nextCount + start[p]!;
    }
    if (occupied <= 1) return measureWholeMesh(vertexCount, targets);

    const order: Int32Array = new Int32Array(triangleCount);
    const fill: Int32Array = start.slice(0, pieceCount);
    for (let f: number = 0; f < triangleCount; ++f) {
      const p: number = pieceOfTriangle[f]!;
      const at: number = fill[p]!;
      fill[p] = at + 1;
      order[at] = f;
    }

    const seen: Uint8Array = new Uint8Array(vertexCount);
    const touched: number[] = [];
    let textures: number = 0;
    let bytes: number = 0;

    for (let piece: number = 0; piece < pieceCount; ++piece) {
      const begin: number = start[piece]!;
      const end: number = start[piece + 1]!;
      if (begin === end || piece % offset === 0) continue;
      touched.length = 0;
      for (let at: number = begin; at < end; ++at) {
        const f: number = order[at]!;
        for (let k: number = 0; k < 3; ++k) {
          const v: number = indices[3 * f + k]!;
          if (seen[v] === 0) {
            seen[v] = 1;
            touched.push(v);
          }
        }
      }
      let pieceTargetCount: number = 0;
      let posEntries: number = 0;
      let normEntries: number = 0;
      for (const t of regions[(piece % offset) - 1]!) {
        const target: IAutoMovieMeshMorphTarget = targets[t]!;
        const verts: ArrayLike<number> | null = target.indices ?? null;
        const positions: ArrayLike<number> = target.positions;
        const normals: ArrayLike<number> | null = target.normals;
        if (verts === null) {
          ++pieceTargetCount;
          for (let i: number = 0; i < touched.length; ++i) {
            const v: number = touched[i]!;
            const o: number = 3 * v;
            if (hasNonzeroTriple(positions, o)) ++posEntries;
            if (normals !== null && hasNonzeroTriple(normals, o)) ++normEntries;
          }
        } else {
          let keptAny: boolean = false;
          for (let k: number = 0; k < verts.length; ++k) {
            if (seen[verts[k]!] === 0) continue;
            keptAny = true;
            const o: number = 3 * k;
            if (hasNonzeroTriple(positions, o)) ++posEntries;
            if (normals !== null && hasNonzeroTriple(normals, o)) ++normEntries;
          }
          if (keptAny) ++pieceTargetCount;
        }
      }
      if (pieceTargetCount > 0) {
        if (pieceTargetCount > MAX_SPARSE_MORPH_TARGETS)
          throw new RangeError(
            `Sparse morph layout supports at most ${MAX_SPARSE_MORPH_TARGETS} targets per region, received ${pieceTargetCount}.`,
          );
        const pieceCost: IMeasureRenderMorphsResult = layoutCost(
          touched.length,
          posEntries,
          normEntries,
        );
        textures += pieceCost.textures;
        bytes += pieceCost.bytes;
      }
      for (let i: number = 0; i < touched.length; ++i) seen[touched[i]!] = 0;
    }

    return { textures, bytes };
  }

  function layoutCost(
    vertexCount: number,
    posEntries: number,
    normEntries: number,
  ): IMeasureRenderMorphsResult {
    const offsetTexels: number = texelArea(vertexCount + 1);
    const posTexels: number = texelArea(posEntries);
    const hasNormals: boolean = normEntries > 0;
    const normTexels: number = hasNormals ? texelArea(normEntries) : 0;
    return {
      textures: hasNormals ? 4 : 2,
      bytes:
        offsetTexels * 4 +
        posTexels * 16 +
        (hasNormals ? offsetTexels * 4 + normTexels * 8 : 0),
    };
  }

  function hasNonzeroTriple(values: ArrayLike<number>, offset: number): boolean {
    const x: number = values[offset]!;
    const y: number = values[offset + 1]!;
    const z: number = values[offset + 2]!;
    return x !== 0 || y !== 0 || z !== 0;
  }

  function texelArea(count: number): number {
    const n: number = Math.max(1, count);
    const width: number = Math.min(
      MAX_MORPH_TEXTURE_WIDTH,
      Math.ceil(Math.sqrt(n)),
    );
    const height: number = Math.ceil(n / width);
    return width * height;
  }
}
