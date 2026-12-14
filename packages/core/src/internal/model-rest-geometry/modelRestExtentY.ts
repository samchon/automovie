import type {
  IAutoMovieComputeModelRestExtentY,
  IAutoMovieModel,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { modelRestExtent } from "./modelRestExtent";

/** Measure model-Y extent in metres from the same placed vertices as the full rest box. */
export function modelRestExtentY(
  model: IAutoMovieModel,
): IAutoMovieComputeModelRestExtentY.IResult {
  const extent: IAutoMovieSubjectBox | null =
    modelRestExtent(model);
  return extent === null ? null : { min: extent.min.y, max: extent.max.y };
}
