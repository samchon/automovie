import type { IAutoMovieRigSurfacePatch } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/** Corners of the polygon that stands for a circle about the origin, from `+X` toward `+Z`. */
export function circleCorners(
  radius: number,
): IAutoMovieRigSurfacePatch.ICorner[] {
  return Array.from({ length: CORNERS }, (_, k) => ({
    x: radius * cosBinary64((2 * Math.PI * k) / CORNERS),
    z: radius * sinBinary64((2 * Math.PI * k) / CORNERS),
  }));
}

/** The polygon misses the circle by 0.9 % of the radius. */
const CORNERS: number = 24;
