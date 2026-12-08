import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieEngineModel } from "../../model/AutoMovieEngineModel";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";

/*
 * Every part realized, placed in the model frame and concatenated into one
 * mesh.
 */
export function merged(model: IAutoMovieModel): IAutoMovieMesh {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    AutoMovieEngineModel.partMatrices(model);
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
