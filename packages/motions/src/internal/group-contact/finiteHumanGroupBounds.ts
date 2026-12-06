import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** Leave indeterminate or inverted extrema to the original leaf reads. */
export function finiteHumanGroupBounds(
  bounds: IAutoMoviePhysicalShapeBounds.IResult,
): IAutoMoviePhysicalShapeBounds.IResult | undefined {
  const { min, max } = bounds;
  return -Infinity < min.x && min.x <= max.x && max.x < Infinity &&
    -Infinity < min.y && min.y <= max.y && max.y < Infinity &&
    -Infinity < min.z && min.z <= max.z && max.z < Infinity
    ? bounds
    : undefined;
}
