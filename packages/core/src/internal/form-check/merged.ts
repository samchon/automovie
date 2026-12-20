import {
  AutoMovieGeometryMeshTopologyOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieCoreModel } from "../../model/AutoMovieCoreModel";

import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;
const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

/*
 * Every part realized, placed in the model frame and concatenated into one
 * mesh.
 */
export function merged(model: IAutoMovieModel): IAutoMovieMesh {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    AutoMovieCoreModel.partMatrices(model);
  const positions: number[] = [];
  const indices: number[] = [];
  for (const part of model.parts) {
    const label: string = `form part "${part.id}"`;
    const mesh: IAutoMovieMesh = placeModelPartMesh(
      realizeGeometry(part.geometry).mesh,
      matrices.get(part) ?? null,
      label,
    );
    const base: number = positions.length / 3;
    for (const value of mesh.positions) positions.push(value);
    for (const index of triangleIndicesOf(mesh, label))
      indices.push(base + index);
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}
