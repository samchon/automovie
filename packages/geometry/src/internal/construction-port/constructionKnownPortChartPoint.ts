import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/*
 * Actual source domains reject trials before calling original functions.
 */
export function constructionKnownPortChartPoint(
  field: IAutoMovieSolidSurface,
  point: AutoMovieVector2Tuple,
): IAutoMovieResult<null, IAutoMovieGeometryError> {
  if (
    field.domain !== undefined &&
    (point[0] < field.domain[0] || point[0] > field.domain[1])
  )
    return refuseGeometry("construction",
      "A known port map leaves its actual neighboring field domain.",
    );
  return { success: true, value: null };
}
