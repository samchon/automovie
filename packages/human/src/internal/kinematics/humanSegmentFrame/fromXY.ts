import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { cross } from "./cross";
import { unit } from "./unit";
import { perpendicular } from "./perpendicular";

export function fromXY(
  origin: AutoMovieVector3Tuple,
  x: AutoMovieVector3Tuple,
  y: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const X: AutoMovieVector3Tuple = unit(x);
  const Y: AutoMovieVector3Tuple = perpendicular(y, X);
  return { origin, axes: [X, Y, cross(X, Y)] };
}
