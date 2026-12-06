import type { IAutoMovieVector3 } from "@automovie/interface";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/*
 * One world axis projected into a plane and renormalized.
 */
export function inPlaneAxis(
  axis: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return normalize(
    subtract(
      axis,
      scale(
        normal,
        dot(axis, normal),
      ),
    ),
  );
}
