import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * The bounds of an extent either side of a centre.
 */
export function aboutPhysicalShapeBoundsFromFrame(
  center: IAutoMovieVector3,
  extent: IAutoMovieVector3,
): IAutoMoviePhysicalShapeBounds.IResult {
  return {
    min: subtractVector3(center, extent),
    max: addVector3(center, extent),
  };
}
