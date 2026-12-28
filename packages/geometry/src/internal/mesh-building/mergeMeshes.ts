import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition";
import type { IPhysicalSources } from "../mesh-topology/physicalMeshPartition/IPhysicalSources";
import { preparePhysicalSources } from "../mesh-topology/physicalMeshPartition/preparePhysicalSources";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { allocateIndices } from "./allocateIndices";
import { allocateStream } from "./allocateStream";

/**
 * Concatenate rigid meshes into one, rebasing each member's indices in
 * declared order.
 *
 * This concatenates; it is not a boolean union, and the kernel has no solid
 * union, intersection or difference. Overlapping members come back with both
 * surfaces, including the parts now inside the other, and a contact edge
 * welded by position belongs to four triangles rather than two, which
 * `validateMeshTopology` reads as non-manifold. A subtraction along a direction the section
 * does not run in, such as a niche stopping partway into a wall, is not
 * offered at all.
 *
 * Normals and texture coordinates survive only when every member carries
 * them. A merged buffer is read by vertex index, so a member without
 * coordinates has no honest filler: zeros would pin its surface to one texel,
 * which reads as flat paint nothing traces back to the merge, while dropping
 * the attribute makes the loss visible at the binding. RGB multipliers and
 * relief weights have an honest identity, one: a member that lacks them
 * receives white or a full weight once any member carries them, and entirely
 * bare inputs acquire neither buffer. Explicit physical source pairs survive
 * every merge; equal pairs across members assert one point and must agree on
 * the current grid, and a member without them contributes `null` entries that
 * keep welding by position. The result owns all of its buffers and metadata.
 *
 * Every member is admitted before anything is appended: a skinned member, an
 * index buffer that is ragged or names a missing vertex, and a normal, UV,
 * colour or relief buffer not aligned to the member's vertices each throw,
 * naming the member's position in the list.
 *
 * @param meshes Rigid members in merge order, only read.
 * @returns One mesh with every member's triangles.
 */
export function mergeMeshes(meshes: readonly IAutoMovieMesh[]): IAutoMovieMesh {
  let totalVertices: number = 0;
  let totalIndices: number = 0;
  let keepPhysical: boolean = false;
  let keepNormals: boolean = true;
  let keepUvs: boolean = true;
  // A set keeps its number, so the sets end at the first one a member lacks.
  let moreSets: number = meshes.length === 0 ? 0 : Infinity;
  let keepColors: boolean = false;
  let keepRelief: boolean = false;
  for (let member: number = 0; member < meshes.length; ++member) {
    const mesh: IAutoMovieMesh = meshes[member]!;
    const label: string = `mesh merge member[${member}]`;
    if (mesh.skin !== null)
      throw new Error("procedural rigid-mesh merge does not accept skinning");
    triangleIndicesOf(mesh, label);
    const count: number = mesh.positions.length / 3;
    if (mesh.normals !== null && mesh.normals.length !== count * 3)
      throw new Error(`${label} needs one normal per vertex`);
    if (mesh.uvs !== null && mesh.uvs.length !== count * 2)
      throw new Error(`${label} needs one uv pair per vertex`);
    if (
      mesh.moreUvs?.some((set: ArrayLike<number>): boolean => set.length !== count * 2)
    )
      throw new Error(`${label} needs one uv pair per vertex in every set`);
    moreSets = Math.min(moreSets, mesh.moreUvs?.length ?? 0);
    if (mesh.colors !== undefined && mesh.colors.length !== count * 3)
      throw new Error(`${label} needs one colour per vertex`);
    if (mesh.reliefWeights !== undefined && mesh.reliefWeights.length !== count)
      throw new Error(`${label} needs one relief weight per vertex`);
    totalVertices += count;
    totalIndices += mesh.indices === null ? count : mesh.indices.length;
    if (mesh.physicalVertices !== undefined) keepPhysical = true;
    if (mesh.normals === null) keepNormals = false;
    if (mesh.uvs === null) keepUvs = false;
    if (mesh.colors !== undefined) keepColors = true;
    if (mesh.reliefWeights !== undefined) keepRelief = true;
  }

  const physicalVertices: IAutoMovieMeshPhysicalVertices = {
    sources: [],
    vertices: keepPhysical ? new Array<number | null>(totalVertices) : [],
  };
  const sourceTable: Map<string, number> = new Map();
  const positions: number[] | Float32Array = allocateStream(
    meshes.map((mesh: IAutoMovieMesh) => mesh.positions),
    totalVertices * 3,
  );
  const normals: number[] | Float32Array = keepNormals
    ? allocateStream(
        meshes.map((mesh: IAutoMovieMesh) => mesh.normals),
        totalVertices * 3,
      )
    : [];
  const uvs: number[] | Float32Array = keepUvs
    ? allocateStream(
        meshes.map((mesh: IAutoMovieMesh) => mesh.uvs),
        totalVertices * 2,
      )
    : [];
  const moreUvs: (number[] | Float32Array)[] = Array.from(
    { length: moreSets },
    (_, set: number) =>
      allocateStream(
        meshes.map((mesh: IAutoMovieMesh) => mesh.moreUvs![set]),
        totalVertices * 2,
      ),
  );
  const colors: number[] | Float32Array = keepColors
    ? allocateStream(
        meshes.map((mesh: IAutoMovieMesh) => mesh.colors),
        totalVertices * 3,
      )
    : [];
  const reliefWeights: number[] | Float32Array = keepRelief
    ? allocateStream(
        meshes.map((mesh: IAutoMovieMesh) => mesh.reliefWeights),
        totalVertices,
      )
    : [];
  const indices: number[] | Uint16Array | Uint32Array = allocateIndices(
    meshes,
    totalVertices,
    totalIndices,
  );

  let vertexBase: number = 0;
  let indexCursor: number = 0;
  for (let m: number = 0; m < meshes.length; ++m) {
    const mesh: IAutoMovieMesh = meshes[m]!;
    const srcPositions: ArrayLike<number> = mesh.positions;
    const posLen: number = srcPositions.length;
    const count: number = posLen / 3;
    if (keepPhysical) {
      if (mesh.physicalVertices === undefined) {
        for (let vertex: number = 0; vertex < count; ++vertex)
          physicalVertices.vertices[vertexBase + vertex] = null;
      } else {
        const resolved = resolveMeshPhysicalVertices(mesh);
        const pvVerts: (number | null)[] = mesh.physicalVertices.vertices;
        const pvSources: IPhysicalSources = preparePhysicalSources(
          mesh.physicalVertices.sources,
        );
        for (let vertex: number = 0; vertex < count; ++vertex) {
          const reference: number | null = pvVerts[vertex] ?? null;
          if (reference === null) {
            physicalVertices.vertices[vertexBase + vertex] = null;
            continue;
          }
          const key: string = resolved.labels[resolved.vertices[vertex]!]!;
          let target: number | undefined = sourceTable.get(key);
          if (target === undefined) {
            target = physicalVertices.sources.length;
            sourceTable.set(key, target);
            physicalVertices.sources.push(pvSources.at(reference));
          }
          physicalVertices.vertices[vertexBase + vertex] = target;
        }
      }
    }
    const posOffset: number = vertexBase * 3;
    if (positions instanceof Float32Array) positions.set(srcPositions, posOffset);
    else
      for (let i: number = 0; i < posLen; ++i)
        positions[posOffset + i] = srcPositions[i]!;
    if (keepNormals) {
      const srcNormals: ArrayLike<number> = mesh.normals!;
      if (normals instanceof Float32Array) normals.set(srcNormals, posOffset);
      else
        for (let i: number = 0; i < posLen; ++i)
          normals[posOffset + i] = srcNormals[i]!;
    }
    if (keepUvs) {
      const srcUvs: ArrayLike<number> = mesh.uvs!;
      const uvOffset: number = vertexBase * 2;
      const uvLen: number = count * 2;
      if (uvs instanceof Float32Array) uvs.set(srcUvs, uvOffset);
      else for (let i: number = 0; i < uvLen; ++i) uvs[uvOffset + i] = srcUvs[i]!;
    }
    for (let set: number = 0; set < moreSets; ++set) {
      const source: ArrayLike<number> = mesh.moreUvs![set]!;
      const target = moreUvs[set]!;
      const uvOffset: number = vertexBase * 2;
      if (target instanceof Float32Array) target.set(source, uvOffset);
      else
        for (let i: number = 0; i < source.length; ++i)
          target[uvOffset + i] = source[i]!;
    }
    if (keepColors) {
      const srcColors: ArrayLike<number> | undefined = mesh.colors;
      if (srcColors === undefined) {
        if (colors instanceof Float32Array)
          colors.fill(1, posOffset, posOffset + posLen);
        else for (let i: number = 0; i < posLen; ++i) colors[posOffset + i] = 1;
      } else if (colors instanceof Float32Array) {
        colors.set(srcColors, posOffset);
      } else {
        for (let i: number = 0; i < posLen; ++i)
          colors[posOffset + i] = srcColors[i]!;
      }
    }
    if (keepRelief) {
      const srcRelief: ArrayLike<number> | undefined = mesh.reliefWeights;
      if (srcRelief === undefined) {
        if (reliefWeights instanceof Float32Array)
          reliefWeights.fill(1, vertexBase, vertexBase + count);
        else
          for (let i: number = 0; i < count; ++i)
            reliefWeights[vertexBase + i] = 1;
      } else if (reliefWeights instanceof Float32Array) {
        reliefWeights.set(srcRelief, vertexBase);
      } else {
        for (let i: number = 0; i < count; ++i)
          reliefWeights[vertexBase + i] = srcRelief[i]!;
      }
    }
    if (mesh.indices === null) {
      for (let i: number = 0; i < count; ++i)
        indices[indexCursor++] = vertexBase + i;
    } else {
      const srcIndices: ArrayLike<number> = mesh.indices;
      const srcLen: number = srcIndices.length;
      for (let i: number = 0; i < srcLen; ++i)
        indices[indexCursor++] = srcIndices[i]! + vertexBase;
    }
    vertexBase += count;
  }
  const result: IAutoMovieMesh = {
    positions,
    normals: keepNormals ? normals : null,
    uvs: keepUvs ? uvs : null,
    ...(moreSets === 0 ? {} : { moreUvs }),
    ...(keepColors ? { colors } : {}),
    ...(keepRelief ? { reliefWeights } : {}),
    indices,
    skin: null,
    ...(keepPhysical ? { physicalVertices } : {}),
  };
  if (keepPhysical) resolveMeshPhysicalVertices(result);
  return result;
}
