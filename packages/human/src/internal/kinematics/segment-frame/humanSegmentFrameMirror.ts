import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../../typings/IAutoMovieHumanSegmentFrame";

/**
 * The twin's frame: the reflection `S = diag(1, 1, -1)` in z = 0 of the origin, X and Y, with Z = X' x Y' = -S Z so the twin stays
 * right-handed. Its joint rotations are `D R D` with `D = diag(1, 1, -1)`, since `S A D` replaces `A` on both sides.
 */
export function humanSegmentFrameMirror(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  function s(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [v[0], v[1], -v[2]];
  }
  const [x, y, z]: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = frame.axes;
  return {
    origin: s(frame.origin),
    axes: [s(x), s(y), AutoMovieGeometrySolidVector.scale(s(z), -1)],
  };
}
