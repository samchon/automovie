import type { IAutoMovieConstructionOutline } from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";

/** Convert an outline to a scalar path of lengths in millimetres. */
export function constructionViewsKnots(
  outline: IAutoMovieConstructionOutline,
): IAutoMovieViewAxis.IAxisKnot1[] {
  return outline.knots.map(
    (k): IAutoMovieViewAxis.IAxisKnot1 => ({
      station: k.station * CONSTRUCTION_VIEWS_SCALE,
      value: k.value * CONSTRUCTION_VIEWS_SCALE,
    }),
  );
}
