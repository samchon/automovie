import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";

/**
 * Measure how far a model's surface reaches from its own root, in metres, in its
 * rest pose: the radius of the least sphere about the root that holds it.
 *
 * @returns Null for a model whose parts hold no vertex.
 */
export function modelRootRadius(model: IAutoMovieModel): number | null {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  let radius: number = 0;
  let vertices: number = 0;
  for (const part of model.parts) {
    const { positions } = placeModelPartMesh(
      realizeGeometry(part.geometry).mesh,
      matrices.get(part) ?? null,
      `population model "${model.id}" part "${part.id}"`,
    );
    for (let at: number = 0; at < positions.length; at += 3, ++vertices)
      radius = Math.max(
        radius,
        hypotBinary64(positions[at]!, positions[at + 1]!, positions[at + 2]!),
      );
  }
  return vertices === 0 ? null : radius;
}
