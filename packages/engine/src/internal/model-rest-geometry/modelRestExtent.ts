import type {
  IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
} from "@automovie/interface";

import { measureRestVertices } from "./measureRestVertices";
import { visitModelRestVertices } from "./visitModelRestVertices";

/** Measure a model directly as its rest vertices are placed. */
export function modelRestExtent(
  model: IAutoMovieModel,
): IAutoMovieComputeModelRestExtent.IResult {
  return measureRestVertices((visit): void =>
    visitModelRestVertices(model, visit),
  );
}
