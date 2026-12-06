import type { IAutoMovieVector3 } from "@automovie/interface";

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
  if (span === 0) return (): IAutoMovieVector3 => from;
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const ratio: number =
      dot(
        subtract(point, from),
        axis,
      ) / span;
    return addScaled(
      from,
      axis,
      Math.min(1, Math.max(0, ratio)),
    );
  };
}
