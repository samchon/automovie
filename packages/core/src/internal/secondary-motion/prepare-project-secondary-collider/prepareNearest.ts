import type { IAutoMovieVector3 } from "@automovie/interface";

import { segmentShare } from "../../segment-geometry/segmentShare";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";

/**
 * A reader of the point of a segment nearest a point.
 */
export function prepareNearest(
  from: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const span: number = dot(axis, axis);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    addScaled(
      from,
      axis,
      segmentShare(dot(subtract(point, from), axis), span),
    );
}
