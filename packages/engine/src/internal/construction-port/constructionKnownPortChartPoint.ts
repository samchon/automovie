import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

/*
 * Actual source domains reject trials before calling original functions.
 */
export function constructionKnownPortChartPoint(
  field: IAutoMovieSolidSurface,
  point: AutoMovieVector2Tuple,
): void {
  if (
    field.domain !== undefined &&
    (point[0] < field.domain[0] || point[0] > field.domain[1])
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port map leaves its actual neighboring field domain.",
    );
}
