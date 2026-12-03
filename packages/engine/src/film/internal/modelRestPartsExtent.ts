import {
  type IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type modelRestParts, visitModelRestVertices } from "./modelRestParts";

/*
 * Measure a model directly as its rest vertices are placed.
 */
export function modelRestExtent(
  model: IAutoMovieModel,
): IAutoMovieComputeModelRestExtent.IResult {
  return measureRestVertices((visit): void =>
    visitModelRestVertices(model, visit),
  );
}

/*
 * The axis-aligned model-space box of parts placed by modelRestParts, or null
 * when no part has a vertex.
 */
export function modelRestPartsExtent(
  parts: readonly modelRestParts.IPart[],
): IAutoMovieComputeModelRestExtent.IResult {
  return measureRestVertices((visit): void => {
    for (const part of parts) for (const point of part.points) visit(point);
  });
}

function measureRestVertices(
  read: (visit: (point: IAutoMovieVector3) => void) => void,
): IAutoMovieComputeModelRestExtent.IResult {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  read((point: IAutoMovieVector3): void => {
    if (point.x < min.x) min.x = point.x;
    if (point.y < min.y) min.y = point.y;
    if (point.z < min.z) min.z = point.z;
    if (point.x > max.x) max.x = point.x;
    if (point.y > max.y) max.y = point.y;
    if (point.z > max.z) max.z = point.z;
  });
  return min.y === Infinity ? null : { min, max };
}
