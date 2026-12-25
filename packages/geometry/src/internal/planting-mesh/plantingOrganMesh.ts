import type {
  IAutoMovieMesh,
  IAutoMoviePlantingGrownOrgan,
} from "@automovie/interface";

import { normalsOf } from "../mesh-building/normalsOf";
import { PLANTING_BLADE } from "./PLANTING_BLADE";

/**
 * The mesh that an organ is drawn and measured with, with every buffer that a
 * drawn plant holds.
 *
 * What the recipe's mesh leaves out follows from its points: each three make a
 * triangle, the normals are those of its faces, and the texture lies flat on its
 * unit square of `x` and `y`.
 */
export function plantingOrganMesh({
  mesh,
}: Pick<IAutoMoviePlantingGrownOrgan, "mesh">): IAutoMovieMesh {
  if (mesh === undefined) return PLANTING_BLADE;
  if (mesh.indices !== null && mesh.normals !== null && mesh.uvs !== null) return mesh;
  const { positions } = mesh;
  const vertices: number[] = Array.from(
    { length: positions.length / 3 },
    (_: unknown, vertex: number): number => vertex,
  );
  const indices: number[] = mesh.indices === null ? vertices : Array.from(mesh.indices);
  return {
    ...mesh,
    indices,
    normals: mesh.normals ?? normalsOf(positions, indices, []),
    uvs: mesh.uvs ??
      vertices.flatMap((vertex: number): number[] => [
        positions[3 * vertex]! + 0.5,
        positions[3 * vertex + 1]! + 0.5,
      ]),
  };
}
