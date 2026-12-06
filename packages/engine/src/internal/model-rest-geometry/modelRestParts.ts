import type { IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelRestPart } from "./IModelRestPart";
import { visitModelRestVertices } from "./visitModelRestVertices";

/**
 * Materialize the placed vertices and triangle topology of each rest part.
 */
export function modelRestParts(model: IAutoMovieModel): IModelRestPart[] {
  const parts: IModelRestPart[] = [];
  let points: IAutoMovieVector3[] = [];
  visitModelRestVertices(
    model,
    (point: IAutoMovieVector3): void => {
      points.push(point);
    },
    (indices: readonly number[] | null, mirrored: boolean): void => {
      parts.push({ points, indices, mirrored });
      points = [];
    },
  );
  return parts;
}
