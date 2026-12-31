import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { transformPoint } from "../matrix/matrix4/transformPoint";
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
  let measured: boolean = false;
  for (const part of model.parts) {
    const matrix: number[] | null = matrices.get(part) ?? null;
    const shape = part.geometry.type === "primitive" ? part.geometry.shape : undefined;
    // The box mesher repeats a corner for each incident face. Its affine
    // image needs just the distinct corners to attain the maximum norm.
    if (shape?.type === "box" || shape?.type === "plane") {
      const x: number = shape.width / 2;
      const y: number = shape.type === "box" ? shape.height / 2 : 0;
      const z: number = shape.depth / 2;
      measured = true;
      if (matrix === null) radius = Math.max(radius, hypotBinary64(x, y, z));
      else {
        const heights: number[] = y === 0 ? [0] : [-y, y];
        for (const px of [-x, x])
          for (const py of heights)
            for (const pz of [-z, z]) {
              const point = transformPoint(matrix, { x: px, y: py, z: pz });
              radius = Math.max(radius, hypotBinary64(point.x, point.y, point.z));
            }
      }
      continue;
    }
    const { positions } = placeModelPartMesh(
      realizeGeometry(part.geometry).mesh,
      matrix,
      `population model "${model.id}" part "${part.id}"`,
    );
    if (positions.length > 0) measured = true;
    for (let at: number = 0; at < positions.length; at += 3)
      radius = Math.max(
        radius,
        hypotBinary64(positions[at]!, positions[at + 1]!, positions[at + 2]!),
      );
  }
  return measured ? radius : null;
}
