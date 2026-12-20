import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

const resolveMeshPhysicalVertices = AutoMovieGeometryMath.resolveMeshPhysicalVertices;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function mergeMeshes(meshes: readonly IAutoMovieMesh[]): IAutoMovieMesh {
  meshes.forEach((mesh: IAutoMovieMesh, member: number): void => {
    const label: string = `mesh merge member[${member}]`;
    if (mesh.skin !== null)
      throw new Error("procedural rigid-mesh merge does not accept skinning");
    triangleIndicesOf(mesh, label);
    const count: number = mesh.positions.length / 3;
    if (mesh.normals !== null && mesh.normals.length !== count * 3)
      throw new Error(`${label} needs one normal per vertex`);
    if (mesh.uvs !== null && mesh.uvs.length !== count * 2)
      throw new Error(`${label} needs one uv pair per vertex`);
    if (mesh.colors !== undefined && mesh.colors.length !== count * 3)
      throw new Error(`${label} needs one colour per vertex`);
    if (mesh.reliefWeights !== undefined && mesh.reliefWeights.length !== count)
      throw new Error(`${label} needs one relief weight per vertex`);
  });
  const keepPhysical: boolean = meshes.some(
    (mesh: IAutoMovieMesh): boolean => mesh.physicalVertices !== undefined,
  );
  const physicalVertices: IAutoMovieMeshPhysicalVertices = {
    sources: [],
    vertices: [],
  };
  const sourceTable: Map<string, number> = new Map();
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const keepNormals: boolean = meshes.every(
    (mesh: IAutoMovieMesh): boolean => mesh.normals !== null,
  );
  const keepUvs: boolean = meshes.every(
    (mesh: IAutoMovieMesh): boolean => mesh.uvs !== null,
  );
  const uvs: number[] = [];
  const keepColors: boolean = meshes.some(
    (mesh: IAutoMovieMesh): boolean => mesh.colors !== undefined,
  );
  const colors: number[] = [];
  const keepRelief: boolean = meshes.some(
    (mesh: IAutoMovieMesh): boolean => mesh.reliefWeights !== undefined,
  );
  const reliefWeights: number[] = [];
  for (const mesh of meshes) {
    const count: number = mesh.positions.length / 3;
    if (keepPhysical) {
      const resolved = resolveMeshPhysicalVertices(mesh);
      for (let vertex: number = 0; vertex < count; vertex++) {
        const reference: number | null =
          mesh.physicalVertices?.vertices[vertex] ?? null;
        if (reference === null) {
          physicalVertices.vertices.push(null);
          continue;
        }
        const source: IAutoMovieMeshPhysicalSource =
          mesh.physicalVertices!.sources[reference]!;
        const key: string =
          resolved.labels[resolved.vertices[vertex]!] ??
          `source:${JSON.stringify([source.domain, source.id])}`;
        let target: number | undefined = sourceTable.get(key);
        if (target === undefined) {
          target = physicalVertices.sources.length;
          sourceTable.set(key, target);
          physicalVertices.sources.push({ ...source });
        }
        physicalVertices.vertices.push(target);
      }
    }
    const base: number = positions.length / 3;
    for (const value of mesh.positions) positions.push(value);
    if (keepNormals) for (const value of mesh.normals!) normals.push(value);
    if (keepUvs) for (const value of mesh.uvs!) uvs.push(value);
    if (keepColors)
      for (let index: number = 0; index < mesh.positions.length; ++index)
        colors.push(mesh.colors === undefined ? 1 : mesh.colors[index]!);
    if (keepRelief)
      for (let index: number = 0; index < count; ++index)
        reliefWeights.push(
          mesh.reliefWeights === undefined ? 1 : mesh.reliefWeights[index]!,
        );
    if (mesh.indices === null)
      for (let index: number = 0; index < count; ++index)
        indices.push(index + base);
    else for (const index of mesh.indices) indices.push(index + base);
  }
  const result: IAutoMovieMesh = {
    positions,
    normals: keepNormals ? normals : null,
    uvs: keepUvs ? uvs : null,
    ...(keepColors ? { colors } : {}),
    ...(keepRelief ? { reliefWeights } : {}),
    indices,
    skin: null,
    ...(keepPhysical ? { physicalVertices } : {}),
  };
  if (keepPhysical) resolveMeshPhysicalVertices(result);
  return result;
}
