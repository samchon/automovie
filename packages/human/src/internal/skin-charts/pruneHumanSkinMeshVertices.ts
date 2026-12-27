import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanPrunedMesh } from "./IHumanPrunedMesh";
import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

/**
 * Atomically prune vertices from a prepared skin mesh while keeping its rig,
 * morph targets, contact regions, UVs, colors, physical vertices and optional
 * material coordinates strictly synchronized.
 *
 * A triangle that names a pruned vertex is dropped. Without indices each three
 * vertices in turn are a triangle. The result keeps that form unless a vertex
 * of a dropped triangle stays, and then names its corners by indices. The input
 * mesh is never mutated.
 *
 * Intended for partial-body and garment-occluded skin culling alongside
 * `GarmentCoverageMask`.
 *
 * @reference [GNM](https://github.com/google/GNM): the pruning of vertices, ported
 *
 * @param mesh Immutable prepared skin mesh.
 * @param keepVertexMask Truthy/nonzero entry retains vertex `v`; falsy/zero prunes it.
 * @param coordinates Optional flat `[owner, station, phase]` per vertex to slice in lockstep.
 */
export function pruneHumanSkinMeshVertices(
  mesh: IAutoMovieMesh,
  keepVertexMask: ArrayLike<number | boolean>,
  coordinates?: ArrayLike<number>,
): IHumanPrunedMesh {
  const positions: number[] | Float32Array = mesh.positions;
  const normals: number[] | Float32Array | null = mesh.normals;
  const uvs: number[] | Float32Array | null = mesh.uvs;
  const colors: number[] | Float32Array | undefined = mesh.colors;
  const relief: number[] | Float32Array | undefined =
    mesh.reliefWeights;
  const indices: number[] | Uint16Array | Uint32Array | null =
    mesh.indices;

  if (positions.length % 3 !== 0)
    throw new RangeError("pruneHumanSkinMeshVertices: positions must be triples.");
  const vertexCount: number = positions.length / 3;
  if (keepVertexMask.length !== vertexCount)
    throw new RangeError(
      `pruneHumanSkinMeshVertices: mask length ${keepVertexMask.length} does not match vertex count ${vertexCount}.`,
    );
  if (normals !== null && normals.length !== 3 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: normals length mismatch.");
  if (uvs !== null && uvs.length !== 2 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: uvs length mismatch.");
  if (mesh.moreUvs?.some((set) => set.length !== 2 * vertexCount))
    throw new RangeError("pruneHumanSkinMeshVertices: moreUvs length mismatch.");
  if (colors !== undefined && colors.length !== 3 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: colors length mismatch.");
  if (relief !== undefined && relief.length !== vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: reliefWeights length mismatch.");
  if (coordinates !== undefined && coordinates.length !== 3 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: coordinates length mismatch.");
  const cornerCount: number = indices?.length ?? vertexCount;
  if (cornerCount % 3 !== 0)
    throw new RangeError("pruneHumanSkinMeshVertices: the corners of the triangles must be triples.");
  if (mesh.skin !== null) {
    const stride: number = mesh.skin.influences ?? 4;
    if (
      mesh.skin.boneIndices.length !== stride * vertexCount ||
      mesh.skin.weights.length !== stride * vertexCount
    )
      throw new RangeError("pruneHumanSkinMeshVertices: skinning arrays do not match vertex count.");
  }
  if (
    mesh.contact !== undefined &&
    mesh.contact.vertexRegions.length !== vertexCount
  )
    throw new RangeError("pruneHumanSkinMeshVertices: contact vertexRegions length mismatch.");

  // Build scatter map (`-1` for pruned) and ascending retained vertex list.
  const vertexMap: Int32Array = new Int32Array(vertexCount).fill(-1);
  let retainedCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (keepVertexMask[v]) vertexMap[v] = retainedCount++;
  }
  const retainedVertices: Int32Array = new Int32Array(retainedCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const mapped: number = vertexMap[v]!;
    if (mapped >= 0) retainedVertices[mapped] = v;
  }

  function sliceAttribute<
    T extends number[] | Float32Array | Uint16Array | Int8Array,
  >(values: T, stride: number): T {
    const out: T = (Array.isArray(values)
      ? new Array<number>(stride * retainedCount)
      : new (values.constructor as new (length: number) => T)(
          stride * retainedCount,
        )) as T;
    for (let i: number = 0; i < retainedCount; ++i) {
      const from: number = stride * retainedVertices[i]!;
      const to: number = stride * i;
      for (let k: number = 0; k < stride; ++k) out[to + k] = values[from + k]!;
    }
    return out;
  }

  // Validate and slice deformation rig and morph targets before geometry.
  const prunedSkin: IAutoMovieMeshSkin | null =
    mesh.skin === null
      ? null
      : {
          ...mesh.skin,
          boneIndices: sliceAttribute(
            mesh.skin.boneIndices,
            mesh.skin.influences ?? 4,
          ),
          weights: sliceAttribute(
            mesh.skin.weights,
            mesh.skin.influences ?? 4,
          ),
          ...(mesh.skin.correctives === undefined ? {} : {
            correctives: carryHumanSkinCorrectives(mesh.skin.correctives, retainedVertices),
          }),
        };

  const prunedTargets: IAutoMovieMeshMorphTarget[] | undefined =
    mesh.targets === undefined
      ? undefined
      : mesh.targets.map((
        morph: IAutoMovieMeshMorphTarget,
      ): IAutoMovieMeshMorphTarget => {
          const {
            indices: morphIndices,
            positions: deltas,
            normals: turns,
          }: IAutoMovieMeshMorphTarget = morph;
          if (morphIndices === undefined || morphIndices === null) {
            return {
              ...morph,
              positions: sliceAttribute(deltas, 3),
              normals: turns === null ? null : sliceAttribute(turns, 3),
            };
          }
          const keptMapped: number[] = [];
          const keptRows: number[] = [];
          for (let row: number = 0; row < morphIndices.length; ++row) {
            const v: number = morphIndices[row]!;
            if (!(Number.isInteger(v) && 0 <= v && v < vertexCount)) {
              throw new RangeError(
                `pruneHumanSkinMeshVertices: morph target "${morph.name}" references out-of-range vertex index ${String(v)} for vertex count ${vertexCount}.`,
              );
            }
            const mapped: number = vertexMap[v]!;
            if (mapped < 0) continue;
            keptMapped.push(mapped);
            keptRows.push(row);
          }
          function gatherRows<T extends number[] | Float32Array>(values: T): T {
            const out: T = (Array.isArray(values)
              ? new Array<number>(3 * keptRows.length)
              : new Float32Array(3 * keptRows.length)) as T;
            for (let i: number = 0; i < keptRows.length; ++i) {
              const from: number = 3 * keptRows[i]!;
              const to: number = 3 * i;
              out[to] = values[from]!;
              out[to + 1] = values[from + 1]!;
              out[to + 2] = values[from + 2]!;
            }
            return out;
          }
          return {
            ...morph,
            indices: Array.isArray(morphIndices)
              ? keptMapped
              : Uint32Array.from(keptMapped),
            positions: gatherRows(deltas),
            normals: turns === null ? null : gatherRows(turns),
          };
        });

  const prunedContact: IAutoMovieMesh["contact"] =
    mesh.contact === undefined
      ? undefined
      : {
          ...mesh.contact,
          vertexRegions: sliceAttribute(mesh.contact.vertexRegions, 1),
        };

  // Remap retained triangles and drop any triangle touching a pruned vertex.
  let droppedTriangles: number = 0;
  const keptFaces: number[] = [];
  const mappedCorners: number[] = [];
  for (let f: number = 0; 3 * f < cornerCount; ++f) {
    const i0: number = indices === null ? 3 * f : indices[3 * f]!;
    const i1: number = indices === null ? 3 * f + 1 : indices[3 * f + 1]!;
    const i2: number = indices === null ? 3 * f + 2 : indices[3 * f + 2]!;
    if (
      !(Number.isInteger(i0) && 0 <= i0 && i0 < vertexCount)
      || !(Number.isInteger(i1) && 0 <= i1 && i1 < vertexCount)
      || !(Number.isInteger(i2) && 0 <= i2 && i2 < vertexCount)
    ) {
      throw new RangeError(
        `pruneHumanSkinMeshVertices: triangle ${f} references out-of-range vertex index (${String(i0)}, ${String(i1)}, ${String(i2)}) for vertex count ${vertexCount}.`,
      );
    }
    const a: number = vertexMap[i0]!;
    const b: number = vertexMap[i1]!;
    const c: number = vertexMap[i2]!;
    if (a < 0 || b < 0 || c < 0) {
      ++droppedTriangles;
      continue;
    }
    keptFaces.push(f);
    mappedCorners.push(a, b, c);
  }
  const retainedTriangles: Int32Array = Int32Array.from(keptFaces);
  // Corners that came in turn stay in turn unless a vertex between them has no triangle.
  const prunedIndices: number[] | Uint16Array | Uint32Array | null =
    indices === null && mappedCorners.length === retainedCount
      ? null
      : Array.isArray(indices)
        ? mappedCorners
        : indices instanceof Uint16Array
          ? Uint16Array.from(mappedCorners)
          : Uint32Array.from(mappedCorners);

  const prunedPositions: number[] | Float32Array = sliceAttribute(positions, 3);
  const prunedNormals: number[] | Float32Array | null =
    normals === null ? null : sliceAttribute(normals, 3);
  const prunedUvs: number[] | Float32Array | null =
    uvs === null ? null : sliceAttribute(uvs, 2);
  const prunedColors: number[] | Float32Array | undefined =
    colors === undefined ? undefined : sliceAttribute(colors, 3);
  const prunedRelief: number[] | Float32Array | undefined =
    relief === undefined ? undefined : sliceAttribute(relief, 1);

  const prunedCoordinates: Float64Array | undefined =
    coordinates === undefined
      ? undefined
      : (() => {
          const out: Float64Array = new Float64Array(3 * retainedCount);
          for (let i: number = 0; i < retainedCount; ++i) {
            const from: number = 3 * retainedVertices[i]!;
            const to: number = 3 * i;
            out[to] = coordinates[from]!;
            out[to + 1] = coordinates[from + 1]!;
            out[to + 2] = coordinates[from + 2]!;
          }
          return out;
        })();

  const prunedMesh: IAutoMovieMesh = {
    positions: prunedPositions,
    normals: prunedNormals,
    uvs: prunedUvs,
    ...(mesh.moreUvs === undefined
      ? {}
      : { moreUvs: mesh.moreUvs.map((set) => sliceAttribute(set, 2)) }),
    indices: prunedIndices,
    ...(prunedColors === undefined ? {} : { colors: prunedColors }),
    ...(prunedRelief === undefined ? {} : { reliefWeights: prunedRelief }),
    ...(mesh.physicalVertices === undefined
      ? {}
      : {
          physicalVertices: {
            sources: mesh.physicalVertices.sources,
            vertices: Array.from(
              retainedVertices,
              (v: number): number | null => mesh.physicalVertices!.vertices[v]!,
            ),
          },
        }),
    skin: prunedSkin,
    ...(prunedTargets === undefined ? {} : { targets: prunedTargets }),
    ...(prunedContact === undefined ? {} : { contact: prunedContact }),
  };

  return {
    mesh: prunedMesh,
    vertexMap,
    retainedVertices,
    retainedTriangles,
    ...(prunedCoordinates === undefined ? {} : { coordinates: prunedCoordinates }),
    droppedVertices: vertexCount - retainedCount,
    droppedTriangles,
  };
}
