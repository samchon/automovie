import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { dot } from "./dot";
import { cross } from "./cross";
import { along } from "./along";
import { unit } from "./unit";

/*
 * A frame from an exact Z and a hint for X: X is the hint made square to Z, Y = Z x X.
 */
export function fromZX(origin: AutoMovieVector3Tuple, z: AutoMovieVector3Tuple, x: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  const Z: AutoMovieVector3Tuple = unit(z);
  const X: AutoMovieVector3Tuple = unit(along(x, Z, -dot(x, Z)));
  return { origin, axes: [X, cross(Z, X), Z] };
}
