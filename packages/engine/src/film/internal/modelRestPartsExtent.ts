import type { IAutoMovieComputeModelRestExtent } from "@automovie/interface";

import { measureRestVertices } from "./measureRestVertices";
import type { modelRestParts } from "./modelRestParts";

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
