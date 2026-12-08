import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionKnownPortSide,
} from "@automovie/interface";

import type { ConstructionKnownPortVector } from "./ConstructionKnownPortVector";
import { constructionKnownPortChartPoint } from "./constructionKnownPortChartPoint";

/*
 * Read one actual chart and preserve original field Point0 separately from its
 * total2.
 */
export function constructionKnownPortPoint(
  side: IAutoMovieConstructionKnownPortSide,
  u: number,
  v: number,
): ConstructionKnownPortVector {
  const chart: AutoMovieVector2Tuple = side.map.point(u, v);
  constructionKnownPortChartPoint(side.field, chart);
  const value: ConstructionKnownPortVector =
    side.field.point?.(chart[0], chart[1]) ??
    side.field.jet(chart[0], chart[1]).p;
  return [...value];
}
