import type {
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { sizedSurface } from "../model-runtime/sizedSurface";

/** The surface that a site of a part states, whose sizes are numbers of that part alone. */
export function partSurface(
  stated: IAutoMovieModelSite.Surface,
): IAutoMovieModelPlaceSurface {
  if (stated.type === "facing")
    throw new RangeError("A site of a part states its surface by points or by sizes, never by the faces that look one way.");
  return sizedSurface(stated, sized, sized);
}

function sized(size: IAutoMovieModelSite.Size): number {
  if (typeof size !== "number")
    throw new RangeError("A site of a part states each size of its surface in metres, never by another part.");
  if (size <= 0) throw new RangeError("A surface size must be positive.");
  return size;
}
