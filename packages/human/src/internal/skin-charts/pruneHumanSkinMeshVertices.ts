import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanPrunedMesh } from "./IHumanPrunedMesh";
import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

/**
 * Atomically prune vertices from a prepared skin mesh while keeping its rig,
 * morph targets, contact regions, UVs, colors, physical vertices and optional
 * material coordinates strictly synchronized.
 *
 * Port of `prune_vertices` from
 * `google/GNM@786bc242b0c37c40009c585baf5de4a3ee1c4539` (Apache-2.0),
 * `gnm/shape/gnm_xnp.py:1295-1402`: validates and slices skinning/deformation
 * arrays before constructing the pruned geometry, maps retained vertex indices
 * via a `-1`/scatter map, drops any triangle referencing a pruned vertex, and
 * slices UVs and vertex attributes in lockstep. The input mesh is never mutated.
 *
 * Intended for partial-body and garment-occluded skin culling alongside
 * `GarmentCoverageMask`.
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
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(mesh);
  const positions: number[] | Float32Array = buffers?.positions ?? mesh.positions;
  const normals: number[] | Float32Array | null = buffers?.normals ?? mesh.normals;
  const uvs: number[] | Float32Array | null = buffers?.uvs ?? mesh.uvs;
  const colors: number[] | Float32Array | undefined = buffers?.colors ?? mesh.colors;
  const relief: number[] | Float32Array | undefined =
    buffers?.reliefWeights ?? mesh.reliefWeights;
  const indices: number[] | Uint16Array | Uint32Array | null =
    buffers?.indices ?? mesh.indices;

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
  if (colors !== undefined && colors.length !== 3 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: colors length mismatch.");
  if (relief !== undefined && relief.length !== vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: reliefWeights length mismatch.");
  if (coordinates !== undefined && coordinates.length !== 3 * vertexCount)
    throw new RangeError("pruneHumanSkinMeshVertices: coordinates length mismatch.");
  if (indices !== null && indices.length % 3 !== 0)
    throw new RangeError("pruneHumanSkinMeshVertices: indices must be triples.");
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
      : mesh.targets.map((morph: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget => {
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
            const mapped: number = vertexMap[morphIndices[row]!]!;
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
  let prunedIndices: number[] | Uint16Array | Uint32Array | null = null;
  let retainedTriangles: Int32Array = new Int32Array(0);
  let droppedTriangles: number = 0;
  if (indices !== null) {
    const faceCount: number = indices.length / 3;
    const keptFaces: number[] = [];
    const mappedCorners: number[] = [];
    for (let f: number = 0; f < faceCount; ++f) {
      const a: number = vertexMap[indices[3 * f]!]!;
      const b: number = vertexMap[indices[3 * f + 1]!]!;
      const c: number = vertexMap[indices[3 * f + 2]!]!;
      if (a < 0 || b < 0 || c < 0) {
        ++droppedTriangles;
        continue;
      }
      keptFaces.push(f);
      mappedCorners.push(a, b, c);
    }
    retainedTriangles = Int32Array.from(keptFaces);
    prunedIndices = Array.isArray(indices)
      ? mappedCorners
      : indices instanceof Uint16Array
        ? Uint16Array.from(mappedCorners)
        : Uint32Array.from(mappedCorners);
  }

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
    positions: Array.isArray(prunedPositions) ? prunedPositions : [],
    normals: Array.isArray(prunedNormals) ? prunedNormals : null,
    uvs: Array.isArray(prunedUvs) ? prunedUvs : null,
    indices: Array.isArray(prunedIndices) ? prunedIndices : null,
    ...(Array.isArray(prunedColors) ? { colors: prunedColors } : {}),
    ...(Array.isArray(prunedRelief) ? { reliefWeights: prunedRelief } : {}),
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

  const typedBuffers: IPreparedMeshBuffers = {
    ...(prunedPositions instanceof Float32Array ? { positions: prunedPositions } : {}),
    ...(prunedNormals instanceof Float32Array ? { normals: prunedNormals } : {}),
    ...(prunedUvs instanceof Float32Array ? { uvs: prunedUvs } : {}),
    ...(prunedColors instanceof Float32Array ? { colors: prunedColors } : {}),
    ...(prunedRelief instanceof Float32Array ? { reliefWeights: prunedRelief } : {}),
    ...(prunedIndices instanceof Uint16Array || prunedIndices instanceof Uint32Array
      ? { indices: prunedIndices }
      : {}),
  };
  if (Object.keys(typedBuffers).length > 0)
    attachPreparedMeshBuffers(prunedMesh, typedBuffers);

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
