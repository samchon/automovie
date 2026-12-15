import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { ALIGNED } from "./ALIGNED";

/**
 * Prepare a direction held within a cone of some degrees about an axis: the
 * direction itself inside it, else turned toward the axis, in their common
 * plane, to the cone's edge.
 */
export function prepareWithinCone(
  degrees: number,
): (
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
) => IAutoMovieVector3 {
  if (degrees >= 180)
    return (direction: IAutoMovieVector3): IAutoMovieVector3 => direction;
  const radians: number = (degrees * Math.PI) / 180;
  const edge: number = Math.cos(radians);
  const rise: number = Math.sin(radians);
  return (
    direction: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const cosine: number = AutoMovieCoreVector3.dot(direction, axis);
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      direction,
      AutoMovieCoreVector3.scale(axis, cosine),
    );
    const sine: number = AutoMovieCoreVector3.length(across);
    if (
      (Math.atan2(sine, cosine) * 180) / Math.PI <= degrees ||
      sine <= ALIGNED
    )
      return direction;
    return AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(axis, edge),
      AutoMovieCoreVector3.scale(across, rise / sine),
    );
  };
}
