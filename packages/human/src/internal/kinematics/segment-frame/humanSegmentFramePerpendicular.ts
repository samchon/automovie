import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

/** `a` made square to `n` and normalized. `a` along `n` has no square part and is refused. */
export function humanSegmentFramePerpendicular(
  a: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  // Cross before normalizing either input. Subtracting a rounded projection
  // can turn two parallel directions into a spurious component along n.
  const normal: AutoMovieVector3Tuple = humanSegmentFrameUnit(AutoMovieGeometrySolidVector.cross(n, a));
  return humanSegmentFrameUnit(AutoMovieGeometrySolidVector.cross(normal, n));
}
