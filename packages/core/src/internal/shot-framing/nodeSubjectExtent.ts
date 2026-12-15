import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { AutoMovieCoreDefaultSubjectHeight } from "../../film/composition/AutoMovieCoreDefaultSubjectHeight";
import { AutoMovieCoreMinMeasuredSubjectHeight } from "../../film/composition/AutoMovieCoreMinMeasuredSubjectHeight";

export function nodeSubjectExtent(
  extent: IAutoMovieSubjectBox | null,
  rigHeight: number | null,
): IAutoMovieSubjectBox {
  const measured: number =
    extent === null ? (rigHeight ?? 0) : extent.max.y - extent.min.y;
  const height: number =
    measured >= AutoMovieCoreMinMeasuredSubjectHeight
      ? measured
      : AutoMovieCoreDefaultSubjectHeight;
  if (extent === null)
    return {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: height, z: 0 },
    };
  return {
    min: extent.min,
    max: { x: extent.max.x, y: extent.min.y + height, z: extent.max.z },
  };
}
