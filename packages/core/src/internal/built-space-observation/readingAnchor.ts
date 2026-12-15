import type {
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EYE_HEIGHT_METERS } from "./EYE_HEIGHT_METERS";

/**
 * The point every interior station is measured against, at reading height.
 *
 * The eye stands at reading height above the space's own floor, and a space
 * whose stated volume narrows with height can leave that point outside itself,
 * so the interior point it was derived from is kept as the fallback.
 */
export function readingAnchor(
  contains: (point: IAutoMovieVector3) => boolean,
  bounds: IAutoMovieSubjectBox,
  interior: IAutoMovieVector3,
): IAutoMovieVector3 {
  const eye: IAutoMovieVector3 = {
    ...interior,
    y:
      bounds.min.y +
      Math.min(
        EYE_HEIGHT_METERS,
        (bounds.max.y - bounds.min.y) / 2,
      ),
  };
  return contains(eye) ? eye : interior;
}
