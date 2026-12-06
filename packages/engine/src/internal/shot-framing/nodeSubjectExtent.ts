import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { AutoMovieEngineDefaultSubjectHeight } from "../../film/AutoMovieEngineDefaultSubjectHeight";
import { AutoMovieEngineMinMeasuredSubjectHeight } from "../../film/AutoMovieEngineMinMeasuredSubjectHeight";

export function nodeSubjectExtent(
  extent: IAutoMovieSubjectBox | null,
  rigHeight: number | null,
): IAutoMovieSubjectBox {
  const measured: number =
    extent === null ? (rigHeight ?? 0) : extent.max.y - extent.min.y;
  const height: number =
    measured >= AutoMovieEngineMinMeasuredSubjectHeight
      ? measured
      : AutoMovieEngineDefaultSubjectHeight;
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
