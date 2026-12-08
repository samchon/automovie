import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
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
    const cosine: number = AutoMovieEngineVector3.dot(direction, axis);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(axis, cosine),
    );
    const sine: number = AutoMovieEngineVector3.length(across);
    if (
      (Math.atan2(sine, cosine) * 180) / Math.PI <= degrees ||
      sine <= ALIGNED
    )
      return direction;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(axis, edge),
      AutoMovieEngineVector3.scale(across, rise / sine),
    );
  };
}
